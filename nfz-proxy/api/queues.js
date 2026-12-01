const upstreamUrl = "https://apinfz.nfz.gov.pl/app-itl-api-pcus/queues";
const allowedOrigins = new Set([
  "https://terminy-leczenia-nfz.pl",
  "https://www.terminy-leczenia-nfz.pl",
  "http://localhost:5173",
]);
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

export async function handleRequest(request, fetchUpstream = fetch) {
  const origin = request.headers.get("origin");
  const headers = new Headers({ Vary: "Origin", "Cache-Control": "no-store" });
  if (origin && allowedOrigins.has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
  }

  const jsonError = (status, error) => {
    const errorHeaders = new Headers(headers);
    errorHeaders.set("Content-Type", "application/json; charset=utf-8");
    return new Response(JSON.stringify({ error }), {
      status,
      headers: errorHeaders,
    });
  };

  if (origin && !allowedOrigins.has(origin))
    return jsonError(403, "Origin not allowed");
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers });
  if (request.method !== "GET") {
    headers.set("Allow", "GET, OPTIONS");
    return jsonError(405, "Method not allowed");
  }

  const params = new URL(request.url).searchParams;
  for (const [key, value] of params) {
    if (
      !allowedParams.has(key) ||
      params.getAll(key).length !== 1 ||
      value.length > 250
    ) {
      return jsonError(400, "Invalid query parameters");
    }
  }
  const target = new URL(upstreamUrl);
  target.search = params.toString();
  try {
    const response = await fetchUpstream(target, {
      method: "GET",
      redirect: "error",
      signal: AbortSignal.timeout(15000),
      headers: { Accept: "application/json" },
    });
    headers.set(
      "Content-Type",
      response.headers.get("content-type") || "application/json; charset=utf-8",
    );
    return new Response(response.body, { status: response.status, headers });
  } catch {
    return jsonError(502, "NFZ API unavailable");
  }
}

export default {
  fetch(request) {
    return handleRequest(request);
  },
};
