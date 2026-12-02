import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { decodeRange, encodeCell, read } from "xlsx-format";
import {
  makeServiceCatalog,
  readServicePair,
  serializeServiceCatalog,
} from "./service-codes.js";

const REQUIRED_HEADERS = [
  "Kod świadczenia",
  "Nazwa świadczenia",
  "Nazwa świadczeniodawcy",
  "Adres komórki",
];

export function findColumns(rows, file) {
  for (let i = 0; i < Math.min(rows.length, 30); i++) {
    const row = rows[i] || [];
    const headers = row.map((value) =>
      typeof value === "string" ? value.trim().replace(/\s+/gu, " ") : "",
    );
    if (!REQUIRED_HEADERS.every((header) => headers.includes(header))) continue;
    const columns = {};
    for (const header of REQUIRED_HEADERS) {
      if (headers.indexOf(header) !== headers.lastIndexOf(header)) {
        throw new Error(`${file}: duplicate header ${header}`);
      }
      columns[header] = headers.indexOf(header);
    }
    return { row: i, columns };
  }
  throw new Error(`${file}: missing required headers`);
}

function metadataValue(cell) {
  const value = cell.value;
  if (value && typeof value === "object") {
    if ("formula" in value || "sharedFormula" in value)
      return value.result ?? "";
    if (Array.isArray(value.richText))
      return value.richText.map((part) => part.text).join("");
    if (typeof value.text === "string") return value.text;
    return "";
  }
  return value ?? "";
}

// Preserve the distinction between literal cells and formulas/rich text:
// only literal strings and unambiguously formatted integers are valid codes.
function readCell(sheet, row, column) {
  const cell = sheet[encodeCell({ r: row, c: column })];
  if (!cell) return { value: null };

  const value = cell.t === "e" ? { error: cell.w ?? cell.v } : cell.v;
  let converted = value ?? null;
  if (cell.f !== undefined) {
    converted = { formula: cell.f, result: value };
  } else if (typeof cell.r === "string" && /<(?:\w+:)?r(?:\s|>)/.test(cell.r)) {
    converted = { richText: [{ text: String(value ?? "") }] };
  }

  // An unknown non-General format must not silently become General.
  const numFmt = cell.z ?? (cell.XF?.numFmtId ? "unknown" : "General");
  return { value: converted, numFmt };
}

export async function collectData(
  daneDir = "dane",
  {
    readDirectory = fs.readdirSync,
    expectedProvinces,
    readWorkbook = async (file) =>
      read(await fs.promises.readFile(file), {
        cellDates: true,
        cellNF: true,
        cellHTML: false,
        sheets: 0,
        nodim: true,
      }),
  } = {},
) {
  const files = readDirectory(daneDir)
    .filter((f) => /\.xlsx$/i.test(f) && !f.startsWith("~$"))
    .sort();
  if (!files.length) throw new Error(`${daneDir}: no XLSX files`);

  const allServices = new Set();
  const allCities = new Set();
  const allProviders = new Set();
  const pairs = [];
  const meta = { wojewodztwa: [], cities: {}, providers: {} };
  const providersByCity = Object.create(null);
  let invalidRows = 0;

  for (const file of files) {
    const woj = path
      .basename(file)
      .replace(/\.xlsx$/i, "")
      .toUpperCase();
    console.log(`Processing ${woj}...`);
    const workbook = await readWorkbook(path.join(daneDir, file));
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    if (!sheet?.["!ref"]) throw new Error(`${file}: empty worksheet`);
    const range = decodeRange(sheet["!ref"]);
    const rowCount = range.e.r + 1;
    const rows = Array.from({ length: Math.min(rowCount, 30) }, (_, row) =>
      Array.from(
        { length: range.e.c + 1 },
        (_, column) => readCell(sheet, row, column).value,
      ),
    );
    const { row: headerRow, columns } = findColumns(rows, file);
    const expectedProvince = expectedProvinces?.[file];
    if (expectedProvinces && !expectedProvince) {
      throw new Error(`${file}: unexpected province file`);
    }
    const headers = rows[headerRow].map((value) =>
      typeof value === "string" ? value.trim().replace(/\s+/gu, " ") : "",
    );
    const provinceCodeCol = headers.indexOf("Kod OW NFZ");
    const provinceNameCol = headers.indexOf("Nazwa województwa");
    if (
      expectedProvince &&
      (provinceCodeCol < 0 ||
        provinceNameCol < 0 ||
        provinceCodeCol !== headers.lastIndexOf("Kod OW NFZ") ||
        provinceNameCol !== headers.lastIndexOf("Nazwa województwa"))
    ) {
      throw new Error(`${file}: missing or duplicate province headers`);
    }
    const codeCol = columns["Kod świadczenia"];
    const nameCol = columns["Nazwa świadczenia"];
    const cities = new Set();
    const providers = new Set();
    const cityProviders = new Map();
    let validPairs = 0;
    let invalid = 0;

    for (let i = headerRow + 1; i < rowCount; i++) {
      const codeCell = readCell(sheet, i, codeCol);
      const nameCell = readCell(sheet, i, nameCol);
      if (codeCell.value != null || nameCell.value != null) {
        if (expectedProvince) {
          const provinceCode = String(
            metadataValue(readCell(sheet, i, provinceCodeCol)),
          )
            .trim()
            .padStart(2, "0");
          const provinceName = String(
            metadataValue(readCell(sheet, i, provinceNameCol)),
          )
            .trim()
            .toUpperCase();
          if (
            provinceCode !== expectedProvince.code ||
            provinceName !== expectedProvince.name
          ) {
            throw new Error(`${file}: unexpected province in row ${i + 1}`);
          }
        }
        const pair = readServicePair(codeCell, nameCell);
        if (pair) {
          pairs.push(pair);
          validPairs++;
        } else {
          invalid++;
        }
      }

      // Keep the existing meta.json contract independent of code validity.
      const nameValue = metadataValue(nameCell);
      if (!nameValue) continue;
      const service = String(nameValue).trim();
      allServices.add(service);
      const city = String(
        metadataValue(readCell(sheet, i, columns["Adres komórki"])) || "",
      )
        .split(";")[0]
        .trim();
      if (city) {
        cities.add(city);
        allCities.add(city);
      }
      const provider = String(
        metadataValue(readCell(sheet, i, columns["Nazwa świadczeniodawcy"])) ||
          "",
      ).trim();
      if (provider) {
        providers.add(provider);
        allProviders.add(provider);
        if (city) {
          if (!cityProviders.has(city)) cityProviders.set(city, new Set());
          cityProviders.get(city).add(provider);
        }
      }
    }

    if (!validPairs) throw new Error(`${file}: no valid code/name pairs`);
    invalidRows += invalid;
    meta.wojewodztwa.push(woj);
    meta.cities[woj] = [...cities].sort();
    meta.providers[woj] = [...providers].sort();
    providersByCity[woj] = Object.fromEntries(
      [...cityProviders]
        .sort(([a], [b]) => a.localeCompare(b, "pl"))
        .map(([city, names]) => [city, [...names].sort()]),
    );
    console.log(
      `  → ${validPairs} valid rows, ${invalid} invalid, ${cities.size} cities`,
    );
  }

  meta.wojewodztwa.sort();
  meta.services = [...allServices].sort();
  meta.allCities = [...allCities].sort();
  meta.allProviders = [...allProviders].sort();
  return {
    meta,
    catalog: makeServiceCatalog(pairs),
    providersByCity,
    invalidRows,
    fileCount: files.length,
  };
}

async function main() {
  const { meta, catalog, providersByCity, invalidRows, fileCount } =
    await collectData();
  const output = serializeServiceCatalog(catalog, meta.services);
  const outDir = "public/dane";
  const catalogPath = path.join(outDir, "service-codes.json");
  const providersPath = path.join(outDir, "providers-by-city.json");
  const providersOutput = JSON.stringify(providersByCity);
  const providersOnly = process.argv.includes("--providers-only");
  if (process.argv.includes("--check")) {
    const metaPath = path.join(outDir, "meta.json");
    if (
      !providersOnly &&
      (!fs.existsSync(metaPath) ||
        JSON.stringify(JSON.parse(fs.readFileSync(metaPath, "utf8"))) !==
          JSON.stringify(meta))
    ) {
      throw new Error(`${metaPath}: missing or out of date`);
    }
    if (
      !providersOnly &&
      (!fs.existsSync(catalogPath) ||
        JSON.stringify(JSON.parse(fs.readFileSync(catalogPath, "utf8"))) !==
          output)
    ) {
      throw new Error(`${catalogPath}: missing or out of date`);
    }
    if (
      !fs.existsSync(providersPath) ||
      JSON.stringify(JSON.parse(fs.readFileSync(providersPath, "utf8"))) !==
        providersOutput
    ) {
      throw new Error(`${providersPath}: missing or out of date`);
    }
  } else {
    fs.mkdirSync(outDir, { recursive: true });
    if (!providersOnly) {
      fs.writeFileSync(path.join(outDir, "meta.json"), JSON.stringify(meta));
      fs.writeFileSync(catalogPath, output);
    }
    fs.writeFileSync(providersPath, providersOutput);
  }
  console.log(
    `\nDone! ${fileCount} regions, ${catalog.length} code/name pairs, ${invalidRows} invalid rows.`,
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  await main();
}
