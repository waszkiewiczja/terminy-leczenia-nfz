import assert from "node:assert/strict";
import { test } from "node:test";
import { handleRequest } from "../api/queues.js";

const base = "https://proxy.example/api/queues";
const origin = "https://terminy-leczenia-nfz.pl";

test("forwards only query parameters to the fixed NFZ endpoint", async () => {
  let received;
  const res = await handleRequest(
    new Request(`${base}?case=1&province=11&benefit=FIZJOTERAPIA&page=1`, {
      headers: { Origin: origin },
    }),
    async (url, options) => {
      received = { url: String(url), options };
      return new Response(
        JSON.stringify({
          data: [{ attributes: { dates: { pcus: "1 mies. 1 tydz." } } }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
  );
  assert.equal(
    received.url,
    "https://apinfz.nfz.gov.pl/app-itl-api-pcus/queues?case=1&province=11&benefit=FIZJOTERAPIA&page=1",
  );
  assert.equal(received.options.redirect, "error");
  assert.equal(res.headers.get("access-control-allow-origin"), origin);
  assert.equal(res.headers.get("vary"), "Origin");
  assert.equal(
    (await res.json()).data[0].attributes.dates.pcus,
    "1 mies. 1 tydz.",
  );
});

test("rejects unexpected origins, methods and query parameters", async () => {
  const neverFetch = () => {
    throw new Error("must not fetch");
  };
  assert.equal(
    (
      await handleRequest(
        new Request(base, { headers: { Origin: "https://other.example" } }),
        neverFetch,
      )
    ).status,
    403,
  );
  assert.equal(
    (await handleRequest(new Request(base, { method: "POST" }), neverFetch))
      .status,
    405,
  );
  assert.equal(
    (
      await handleRequest(
        new Request(`${base}?url=https://other.example`),
        neverFetch,
      )
    ).status,
    400,
  );
  assert.equal(
    (await handleRequest(new Request(`${base}?case=1&case=2`), neverFetch))
      .status,
    400,
  );
});

test("allows production origins and rejects localhost for GET and preflight", async () => {
  for (const productionOrigin of [
    origin,
    "https://www.terminy-leczenia-nfz.pl",
  ]) {
    const res = await handleRequest(
      new Request(base, {
        method: "OPTIONS",
        headers: { Origin: productionOrigin },
      }),
    );
    assert.equal(res.status, 204);
    assert.equal(
      res.headers.get("access-control-allow-origin"),
      productionOrigin,
    );
  }

  for (const method of ["GET", "OPTIONS"]) {
    const res = await handleRequest(
      new Request(base, {
        method,
        headers: { Origin: "http://localhost:5173" },
      }),
      () => {
        throw new Error("must not fetch");
      },
    );
    assert.equal(res.status, 403);
    assert.equal(res.headers.get("access-control-allow-origin"), null);
  }
});

test("supports preflight and propagates upstream errors", async () => {
  const preflight = await handleRequest(
    new Request(base, { method: "OPTIONS", headers: { Origin: origin } }),
  );
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), origin);
  const failed = await handleRequest(
    new Request(base, { headers: { Origin: origin } }),
    async () => new Response('{"errors":[]}', { status: 400 }),
  );
  assert.equal(failed.status, 400);
  assert.deepEqual(await failed.json(), { errors: [] });
  const unavailable = await handleRequest(
    new Request(base, { headers: { Origin: origin } }),
    async () => {
      throw new Error("unavailable");
    },
  );
  assert.equal(unavailable.status, 502);
  assert.equal(unavailable.headers.get("access-control-allow-origin"), origin);
});
