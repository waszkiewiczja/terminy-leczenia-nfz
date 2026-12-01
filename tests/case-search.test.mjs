import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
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
const { buildCombos } = await vite.ssrLoadModule("/src/App.tsx");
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
