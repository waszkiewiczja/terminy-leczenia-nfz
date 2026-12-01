import { setTimeout as delay } from "node:timers/promises";

const upstreamUrl = "https://apinfz.nfz.gov.pl/app-itl-api-pcus/queues";
const allowedParams = new Set([
  "page",
  "limit",
  "format",
  "case",
  "province",
  "benefit",
  "locality",
  "provider",
]);
const retryableStatuses = new Set([429, 500, 502, 503, 504]);
const maxAttempts = 3;

function retryDelay(response, attempt) {
  const retryAfter = response?.headers.get("retry-after");
  if (retryAfter) {
    const seconds = Number(retryAfter);
    const milliseconds = Number.isFinite(seconds)
      ? seconds * 1000
      : Date.parse(retryAfter) - Date.now();
    if (Number.isFinite(milliseconds)) {
      return Math.max(0, Math.min(milliseconds, 10000));
    }
  }
  return 500 * 2 ** (attempt - 1);
}

/**
 * Local development only. Browser headers and cookies are never sent to NFZ.
 * @param {object} [options]
 * @param {typeof fetch} [options.fetchImpl]
 * @param {typeof delay} [options.wait]
 * @param {number} [options.timeoutMs]
 * @param {{ error: (message: string) => void, warn: (message: string) => void }} [options.logger]
 */
export function createNfzProxyMiddleware({
  fetchImpl = fetch,
  wait = delay,
  timeoutMs = 15000,
  logger = console,
} = {}) {
  return async (req, res, next) => {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname !== "/nfz-api" && !url.pathname.startsWith("/nfz-api/")) {
      next();
      return;
    }

    const sendError = (status, error) => {
      res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify({ error }));
    };

    if (url.pathname !== "/nfz-api/queues") {
      sendError(404, "Unknown NFZ proxy endpoint");
      return;
    }
    if (req.method !== "GET") {
      res.setHeader("Allow", "GET");
      sendError(405, "Method not allowed");
      return;
    }
    for (const [key, value] of url.searchParams) {
      if (
        !allowedParams.has(key) ||
        url.searchParams.getAll(key).length !== 1 ||
        value.length > 250
      ) {
        sendError(400, "Invalid query parameters");
        return;
      }
    }

    const target = new URL(upstreamUrl);
    target.search = url.search;
    const clientAbort = new AbortController();
    res.on("close", () => {
      if (!res.writableEnded) clientAbort.abort();
    });

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      let response;
      try {
        response = await fetchImpl(target, {
          method: "GET",
          headers: { Accept: "application/json" },
          redirect: "error",
          signal: AbortSignal.any([
            clientAbort.signal,
            AbortSignal.timeout(timeoutMs),
          ]),
        });
        if (retryableStatuses.has(response.status) && attempt < maxAttempts) {
          await response.body?.cancel();
        } else {
          const body = Buffer.from(await response.arrayBuffer());
          if (clientAbort.signal.aborted) return;
          res.writeHead(response.status, {
            "Content-Type":
              response.headers.get("content-type") ||
              "application/json; charset=utf-8",
            "Cache-Control": "no-store",
          });
          res.end(body);
          return;
        }
      } catch (error) {
        if (clientAbort.signal.aborted) return;
        if (attempt === maxAttempts) {
          const reason = error?.cause?.code || error?.message || String(error);
          logger.error(`[nfz-proxy] NFZ API unavailable: ${reason}`);
          sendError(502, "NFZ API unavailable");
          return;
        }
      }

      logger.warn(
        `[nfz-proxy] NFZ request failed; retrying (${attempt}/${maxAttempts - 1})`,
      );
      try {
        await wait(retryDelay(response, attempt), undefined, {
          signal: clientAbort.signal,
        });
      } catch {
        return;
      }
    }
  };
}
