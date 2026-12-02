import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { collectData } from "./convert.js";
import { serializeServiceCatalog } from "./service-codes.js";

const DOWNLOAD_URL = "https://gsl.nfz.gov.pl/GSL/GSL/PobierzPlikDanych";
const DANE_DIR = "dane";
const PROVINCES = [
  ["01", "dolnośląskie"],
  ["02", "kujawsko-pomorskie"],
  ["03", "lubelskie"],
  ["04", "lubuskie"],
  ["05", "łódzkie"],
  ["06", "małopolskie"],
  ["07", "mazowieckie"],
  ["08", "opolskie"],
  ["09", "podkarpackie"],
  ["10", "podlaskie"],
  ["11", "pomorskie"],
  ["12", "śląskie"],
  ["13", "świętokrzyskie"],
  ["14", "warmińsko-mazurskie"],
  ["15", "wielkopolskie"],
  ["16", "zachodniopomorskie"],
];

export function isUnchanged(body, oldSize, readPrevious) {
  return oldSize === body.length && readPrevious().equals(body);
}

async function main() {
  const expectedProvinces = Object.fromEntries(
    PROVINCES.map(([code, name]) => [
      `${name}.xlsx`,
      { code, name: name.toUpperCase() },
    ]),
  );
  if (fs.existsSync(DANE_DIR)) {
    const unexpected = fs
      .readdirSync(DANE_DIR)
      .filter(
        (file) =>
          /\.xlsx$/i.test(file) &&
          !file.startsWith("~$") &&
          !Object.hasOwn(expectedProvinces, file),
      );
    if (unexpected.length) {
      throw new Error(
        `Unexpected XLSX files in ${DANE_DIR}: ${unexpected.join(", ")}`,
      );
    }
  }

  const stagingDir = fs.mkdtempSync(path.join(os.tmpdir(), "nfz-data-"));
  try {
    for (const [code, name] of PROVINCES) {
      const filename = `${name}.xlsx`;
      const url = new URL(DOWNLOAD_URL);
      url.searchParams.set("woj", code);
      console.log(`Downloading ${filename} from ${url}...`);
      const response = await fetch(url, {
        redirect: "error",
        signal: AbortSignal.timeout(60000),
        headers: { "User-Agent": "Mozilla/5.0" },
      });
      if (!response.ok) throw new Error(`${filename}: HTTP ${response.status}`);
      const body = Buffer.from(await response.arrayBuffer());
      if (body.length < 4 || body[0] !== 0x50 || body[1] !== 0x4b) {
        throw new Error(`${filename}: response is not an XLSX file`);
      }
      fs.writeFileSync(path.join(stagingDir, filename), body);
      console.log(`  Downloaded ${body.length} bytes`);
    }

    // Validate the entire batch before replacing any existing files.
    const { meta, catalog, invalidRows, fileCount } = await collectData(
      stagingDir,
      { expectedProvinces },
    );
    if (fileCount !== PROVINCES.length || invalidRows !== 0) {
      throw new Error(
        `Incomplete or invalid data: ${fileCount} files, ${invalidRows} invalid rows`,
      );
    }
    serializeServiceCatalog(catalog, meta.services);

    fs.mkdirSync(DANE_DIR, { recursive: true });
    let changed = false;
    for (const [, name] of PROVINCES) {
      const filename = `${name}.xlsx`;
      const destination = path.join(DANE_DIR, filename);
      const body = fs.readFileSync(path.join(stagingDir, filename));
      const oldSize = fs.existsSync(destination)
        ? fs.statSync(destination).size
        : undefined;
      if (isUnchanged(body, oldSize, () => fs.readFileSync(destination))) {
        console.log(`${filename}: unchanged`);
        continue;
      }
      fs.writeFileSync(destination, body);
      console.log(`${filename}: updated (${body.length} bytes)`);
      changed = true;
    }
    console.log(`\nDATA_CHANGED=${changed}`);
  } finally {
    fs.rmSync(stagingDir, { recursive: true, force: true });
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}
