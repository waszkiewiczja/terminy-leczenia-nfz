import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

let server;
let mapQueueToRecord;
let sortResults;
let ResultsTable;
let LangProvider;
let fetchQueuesPage;

before(async () => {
  server = await createServer({
    appType: "custom",
    server: { middlewareMode: true },
    logLevel: "error",
  });
  ({ mapQueueToRecord } = await server.ssrLoadModule(
    "/src/functions/mapQueueToRecord.ts",
  ));
  ({ sortResults } = await server.ssrLoadModule(
    "/src/functions/sortResults.ts",
  ));
  ({ ResultsTable } = await server.ssrLoadModule("/src/ResultsTable.tsx"));
  ({ LangProvider } = await server.ssrLoadModule("/src/lang/LangContext.tsx"));
  ({ fetchQueuesPage } = await server.ssrLoadModule("/src/api/nfzApi.ts"));
});

after(async () => {
  await server?.close();
});

function makeEntry(pcus, dates = { pcus }) {
  return {
    type: "queue",
    id: "1",
    attributes: {
      case: 1,
      benefit: "TEST",
      provider: "PLACÓWKA",
      place: "PORADNIA",
      address: "ULICA",
      locality: "MIASTO",
      phone: "",
      "benefits-for-children": "N",
      statistics: null,
      dates,
    },
  };
}

test("mapping preserves NFZ PCUS text and distinguishes missing from zero days", () => {
  for (const value of [undefined, null, "", "  "]) {
    assert.equal(mapQueueToRecord(makeEntry(value)).pcus, null);
  }
  assert.equal(mapQueueToRecord(makeEntry(null, null)).pcus, null);
  assert.equal(mapQueueToRecord(makeEntry("0 dni")).pcus, "0 dni");
  assert.equal(
    mapQueueToRecord(makeEntry("1 mies. 1 tydz.")).pcus,
    "1 mies. 1 tydz.",
  );
});

test("queue requests use the proxy and preserve NFZ pagination", async () => {
  const originalFetch = globalThis.fetch;
  let url;
  globalThis.fetch = async (input) => {
    url = new URL(input, "http://localhost:5173");
    return new Response(
      JSON.stringify({
        data: [makeEntry("23 dni")],
        links: { next: "/queues?page=2" },
      }),
      { status: 200 },
    );
  };
  try {
    const result = await fetchQueuesPage(
      { caseType: 1, province: "11", benefit: "FIZJOTERAPIA AMBULATORYJNA" },
      1,
    );
    assert.equal(url.pathname, "/nfz-api/queues");
    assert.equal(url.searchParams.get("benefit"), "FIZJOTERAPIA AMBULATORYJNA");
    assert.equal(url.searchParams.get("province"), "11");
    assert.equal(result.entries[0].attributes.dates.pcus, "23 dni");
    assert.equal(result.hasMore, true);
    globalThis.fetch = async () => new Response(null, { status: 502 });
    await assert.rejects(
      fetchQueuesPage({ caseType: 1, province: "11", benefit: "TEST" }, 1),
      /502/,
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("results retain the API order when additional pages are loaded", () => {
  const records = [
    mapQueueToRecord(makeEntry(null)),
    mapQueueToRecord(makeEntry("12 dni")),
    mapQueueToRecord(makeEntry("0 dni")),
    mapQueueToRecord(makeEntry("1 mies. 1 tydz.")),
  ];
  const sorted = sortResults(records);
  assert.notEqual(sorted, records);
  assert.deepEqual(sorted, records);

  const loadedMore = sortResults([
    ...sorted,
    mapQueueToRecord(makeEntry("2 tyg.")),
  ]);
  assert.deepEqual(
    loadedMore.map((record) => record.pcus),
    [null, "12 dni", "0 dni", "1 mies. 1 tydz.", "2 tyg."],
  );
});

for (const [lang, missing] of [
  ["pl", "Brak danych"],
  ["en", "No data"],
]) {
  test(`desktop and mobile results distinguish missing and known waiting times (${lang})`, () => {
    const results = [null, "0 dni", "23 dni", "1 mies. 1 tydz."].map((pcus) =>
      mapQueueToRecord(makeEntry(pcus)),
    );
    const filters = {
      dzieci: false,
      swiadczenie: "TEST",
      wojewodztwo: [],
      miejscowosc: "",
      szpital: "",
    };
    const html = renderToStaticMarkup(
      createElement(
        LangProvider,
        { lang },
        createElement(ResultsTable, { results, loading: false, filters }),
      ),
    );

    for (const text of [missing, "0 dni", "23 dni", "1 mies. 1 tydz."]) {
      assert.ok(html.includes(`<td class="termin">${text}</td>`));
      assert.ok(html.includes(`<div class="card-termin"><span>${text}</span>`));
    }
  });
}
