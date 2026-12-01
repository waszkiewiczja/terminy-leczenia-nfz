import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { arrayToSheet, createWorkbook, write } from "xlsx-format";
import { collectData, findColumns } from "../scripts/convert.js";
import {
  makeServiceCatalog,
  readServicePair,
  serializeServiceCatalog,
} from "../scripts/service-codes.js";

const headers = [
  "Kod świadczenia",
  "Nazwa świadczenia",
  "Nazwa świadczeniodawcy",
  "Adres komórki",
];

test("service identifiers retain leading zeroes and reject ambiguous formats", () => {
  const name = { value: " Poradnia " };
  assert.deepEqual(readServicePair({ value: " 00012 " }, name), {
    code: "00012",
    name: "Poradnia",
  });
  assert.deepEqual(readServicePair({ value: 12, numFmt: "00000" }, name), {
    code: "00012",
    name: "Poradnia",
  });
  for (const cell of [
    { value: 12, numFmt: "0.00" },
    { value: 12, numFmt: "unknown" },
    { value: 1.5 },
    { value: Number.MAX_SAFE_INTEGER + 1 },
    { value: { formula: "6+6", result: 12 } },
  ]) {
    assert.equal(readServicePair(cell, name), null);
  }
});

test("headers are located within the first 30 rows and must be unique", () => {
  assert.equal(findColumns([["Title"], headers], "test.xlsx").row, 1);
  assert.throws(
    () => findColumns([[...headers, headers[0]]], "test.xlsx"),
    /duplicate header/,
  );
  assert.throws(
    () =>
      findColumns(
        Array.from({ length: 30 }, () => []).concat([headers]),
        "test.xlsx",
      ),
    /missing required headers/,
  );
});

test("catalog is deterministic and references the original service names", () => {
  const catalog = makeServiceCatalog([
    { code: "2", name: "B" },
    { code: "01", name: "A" },
    { code: "2", name: "B" },
  ]);
  assert.deepEqual(catalog, [
    { code: "01", name: "A" },
    { code: "2", name: "B" },
  ]);
  const result = JSON.parse(serializeServiceCatalog(catalog, ["A", "B"]));
  assert.deepEqual(result.pairs, [
    ["01", 0],
    ["2", 1],
  ]);
  assert.match(result.servicesSha256, /^[a-f0-9]{64}$/);
  assert.throws(
    () => serializeServiceCatalog(catalog, ["A"]),
    /Name not found/,
  );
});

test("reads XLSX data, cell formats, cached formulas, and metadata", async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "nfz-xlsx-"));
  t.after(() => rm(dir, { recursive: true, force: true }));

  const sheet = arrayToSheet([
    ["Nagłówek raportu"],
    headers,
    [12, "Poradnia A", "Przychodnia A", "Warszawa; ul. A"],
    ["00042", "Poradnia B", "Przychodnia B", "Kraków; ul. B"],
    [13, "Poradnia C", "Przychodnia C", "Gdańsk; ul. C"],
    [14, "Poradnia D", "Przychodnia D", "Poznań; ul. D"],
  ]);
  sheet.A3.z = "00000";
  sheet.A5.z = "0.00";
  sheet.A6.f = "7+7";
  const workbook = createWorkbook(sheet, "Dane");
  await writeFile(
    path.join(dir, "test.xlsx"),
    await write(workbook, { cellStyles: true }),
  );
  await writeFile(path.join(dir, "~$temporary.xlsx"), "not an xlsx");

  const { meta, catalog, invalidRows, fileCount } = await collectData(dir);
  assert.equal(fileCount, 1);
  assert.equal(invalidRows, 2);
  assert.deepEqual(catalog, [
    { code: "00012", name: "Poradnia A" },
    { code: "00042", name: "Poradnia B" },
  ]);
  assert.deepEqual(meta.wojewodztwa, ["TEST"]);
  assert.deepEqual(meta.cities.TEST, [
    "Gdańsk",
    "Kraków",
    "Poznań",
    "Warszawa",
  ]);
  assert.deepEqual(meta.services, [
    "Poradnia A",
    "Poradnia B",
    "Poradnia C",
    "Poradnia D",
  ]);
});

test("formula and rich-text values are metadata, not literal service pairs", async () => {
  const sheet = arrayToSheet([
    headers,
    ["001", "Zwykła nazwa", "A", "Warszawa"],
    ["002", "Tekst formatowany", "B", "Kraków"],
    ["003", "Wynik formuły", "C", "Gdańsk"],
  ]);
  sheet.B3.r = "<r><t>Tekst formatowany</t></r>";
  sheet.B4.f = '"Wynik formuły"';
  const { meta, catalog, invalidRows } = await collectData("data", {
    readDirectory: () => ["test.xlsx"],
    readWorkbook: async () => createWorkbook(sheet, "Dane"),
  });
  assert.deepEqual(catalog, [{ code: "001", name: "Zwykła nazwa" }]);
  assert.equal(invalidRows, 2);
  assert.deepEqual(meta.services, [
    "Tekst formatowany",
    "Wynik formuły",
    "Zwykła nazwa",
  ]);
});

test("groups providers by city and province, deduplicating only valid associations", async () => {
  const sheets = {
    "pierwsze.xlsx": arrayToSheet([
      headers,
      ["01", "Poradnia", "Placówka A", "Wspólna; ul. 1"],
      ["02", "Poradnia", "Placówka A", "Wspólna; ul. 2"],
      ["03", "Poradnia", "Placówka B", "Wspólna; ul. 3"],
      ["04", "Poradnia", "Placówka C", "Inna; ul. 4"],
      ["05", "Poradnia", "Bez miasta", "; ul. 5"],
      ["06", "Poradnia", "", "Bez placówki; ul. 6"],
      ["07", "", "Bez świadczenia", "Wspólna; ul. 7"],
      [1.5, "Poradnia", "Błędny kod", "Wspólna; ul. 8"],
    ]),
    "drugie.xlsx": arrayToSheet([
      headers,
      ["01", "Poradnia", "Placówka D", "Wspólna; ul. 1"],
    ]),
  };
  const { providersByCity, meta } = await collectData("data", {
    readDirectory: () => Object.keys(sheets),
    readWorkbook: async (file) =>
      createWorkbook(sheets[path.basename(file)], "Dane"),
  });

  assert.deepEqual(providersByCity.PIERWSZE.Wspólna, [
    "Błędny kod",
    "Placówka A",
    "Placówka B",
  ]);
  assert.deepEqual(providersByCity.PIERWSZE.Inna, ["Placówka C"]);
  assert.equal(providersByCity.PIERWSZE["Bez placówki"], undefined);
  assert.deepEqual(providersByCity.DRUGIE.Wspólna, ["Placówka D"]);
  assert.ok(meta.providers.PIERWSZE.includes("Bez miasta"));
});

test("reports missing input and malformed workbooks", async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "nfz-xlsx-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await assert.rejects(collectData(dir), /no XLSX files/);
  await writeFile(path.join(dir, "invalid.xlsx"), "invalid");
  await assert.rejects(collectData(dir));
});
