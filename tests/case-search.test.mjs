import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import react from "@vitejs/plugin-react";
import { createServer } from "vite";

const cacheDir = await mkdtemp(path.join(os.tmpdir(), "nfz-case-tests-"));
const vite = await createServer({
  configFile: false,
  cacheDir,
  plugins: [react()],
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true },
  appType: "custom",
});
const { buildCombos } = await vite.ssrLoadModule(
  "/src/functions/buildCombos.ts",
);
const { filterRecord } = await vite.ssrLoadModule(
  "/src/functions/filterRecord.ts",
);
const { fetchPage } = await vite.ssrLoadModule("/src/functions/fetchPage.ts");
const { INITIAL_META } = await vite.ssrLoadModule(
  "/src/functions/initialMeta.ts",
);
const { setMetaTag } = await vite.ssrLoadModule("/src/functions/setMetaTag.ts");
const { toTitleCase } = await vite.ssrLoadModule(
  "/src/functions/toTitleCase.ts",
);
const { buildShareUrl } = await vite.ssrLoadModule("/src/ResultsTable.tsx");
const { filtersFromParams } = await vite.ssrLoadModule(
  "/src/functions/filtersFromParams.ts",
);
const { SearchForm } = await vite.ssrLoadModule("/src/SearchForm.tsx");
const { LangProvider } = await vite.ssrLoadModule("/src/lang/LangContext.tsx");
test.after(async () => {
  await vite.close();
  await rm(cacheDir, { recursive: true, force: true });
});

const filters = {
  dzieci: false,
  pilny: false,
  swiadczenie: "REZONANS MAGNETYCZNY",
  wojewodztwo: ["MAZOWIECKIE"],
  miejscowosc: "Warszawa",
  szpital: "Placówka",
};

test("children's services filter matches only when enabled", () => {
  for (const dzieci of [false, true]) {
    for (const recordDzieci of [false, true]) {
      assert.equal(
        filterRecord({ dzieci: recordDzieci }, { ...filters, dzieci }),
        !dzieci || recordDzieci,
      );
    }
  }
});

test("fetchPage retains successful pages for retry and filters results", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  let shouldFail = true;
  const entries = [
    { attributes: { benefit: "Dzieci", "benefits-for-children": "Y" } },
    { attributes: { benefit: "Dorośli", "benefits-for-children": "N" } },
  ];
  try {
    globalThis.fetch = async (url) => {
      const province = new URL(url, "https://example.com").searchParams.get(
        "province",
      );
      requests.push(province);
      if (province === "06" && shouldFail) throw new Error("network error");
      return {
        ok: true,
        json: async () => ({
          data: province === "07" ? entries : [],
          links: { next: province === "07" ? "next" : null },
        }),
      };
    };
    const params = buildCombos({
      ...filters,
      wojewodztwo: ["MAZOWIECKIE", "MAŁOPOLSKIE"],
    });
    const combos = params.map((param) => ({
      params: param,
      page: 1,
      hasMore: true,
    }));
    const failed = await fetchPage(combos, { ...filters, dzieci: true });
    assert.equal(failed.failed, true);
    assert.deepEqual(failed.records, []);
    assert.deepEqual(failed.updatedCombos[0].pending, {
      entries,
      hasMore: true,
    });
    assert.equal(failed.updatedCombos[1].pending, undefined);

    shouldFail = false;
    const result = await fetchPage(failed.updatedCombos, {
      ...filters,
      dzieci: true,
    });
    assert.equal(result.failed, false);
    assert.deepEqual(requests, ["07", "06", "06"]);
    assert.deepEqual(
      result.records.map((record) => record.sw),
      ["Dzieci"],
    );
    assert.deepEqual(
      result.updatedCombos.map(({ page, hasMore, pending }) => ({
        page,
        hasMore,
        pending,
      })),
      [
        { page: 2, hasMore: true, pending: undefined },
        { page: 2, hasMore: false, pending: undefined },
      ],
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("initial metadata uses the same province order as the metadata file", async () => {
  const meta = JSON.parse(
    await readFile(
      new URL("../public/dane/meta.json", import.meta.url),
      "utf8",
    ),
  );
  assert.deepEqual(INITIAL_META.wojewodztwa, meta.wojewodztwa);
});

test("title casing normalizes whitespace and letter case", () => {
  assert.equal(
    toTitleCase("  PORADNIA   KARDIOLOGICZNA  "),
    "Poradnia Kardiologiczna",
  );
  assert.equal(toTitleCase("  "), "");
});

test("meta tags are updated when present and are safe during SSR", () => {
  const originalDocument = globalThis.document;
  try {
    delete globalThis.document;
    assert.doesNotThrow(() => setMetaTag("name", "twitter:title", "Tytuł"));

    const calls = [];
    globalThis.document = {
      querySelector: (selector) => {
        calls.push(selector);
        return selector === 'meta[property="og:title"]'
          ? { setAttribute: (...args) => calls.push(args) }
          : null;
      },
    };
    setMetaTag("property", "og:title", "Tytuł");
    setMetaTag("name", "missing", "Tytuł");
    assert.deepEqual(calls, [
      'meta[property="og:title"]',
      ["content", "Tytuł"],
      'meta[name="missing"]',
    ]);
  } finally {
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
  }
});

test("search uses exactly one medical category and preserves other filters", () => {
  for (const [pilny, caseType] of [
    [false, 1],
    [true, 2],
  ]) {
    assert.deepEqual(buildCombos({ ...filters, pilny }), [
      {
        caseType,
        province: "07",
        benefit: filters.swiadczenie,
        locality: filters.miejscowosc,
        provider: filters.szpital,
      },
    ]);
  }
});

test("shared links restore the selected category and older links default to stable", () => {
  const originalWindow = globalThis.window;
  try {
    globalThis.window = {
      location: { origin: "https://example.com", pathname: "/en/", search: "" },
    };
    for (const pilny of [false, true]) {
      const selected = { ...filters, pilny, dzieci: true };
      const url = new URL(buildShareUrl(selected));
      assert.equal(url.searchParams.get("c"), pilny ? "2" : null);
      globalThis.window.location.search = url.search;
      assert.deepEqual(filtersFromParams(), selected);
    }
    globalThis.window.location.search = "?s=Poradnia&w=MAZOWIECKIE&c=invalid";
    assert.equal(filtersFromParams().pilny, false);
  } finally {
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
  }
});

test("urgent checkbox precedes children and reflects the selection in both languages", () => {
  const meta = {
    wojewodztwa: [],
    services: [],
    cities: {},
    allCities: [],
    providers: {},
    allProviders: [],
  };
  for (const [lang, urgent, children] of [
    ["pl", "Przypadek pilny", "Świadczenia udzielane dzieciom"],
    ["en", "Urgent case", "Services for children"],
  ]) {
    for (const pilny of [false, true]) {
      const html = renderToStaticMarkup(
        createElement(
          LangProvider,
          { lang },
          createElement(SearchForm, {
            meta,
            filters: { ...filters, pilny },
            onFiltersChange: () => {},
            onSearch: () => {},
            loading: false,
          }),
        ),
      );
      const urgentLabel = html.match(
        new RegExp(`<label><input type="checkbox"([^>]*)/>${urgent}</label>`),
      );
      assert.ok(urgentLabel);
      assert.equal(urgentLabel[1].includes("checked"), pilny);
      assert.ok(html.indexOf(urgent) < html.indexOf(children));
    }
  }
});
