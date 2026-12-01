import { createHash } from "node:crypto";

// Codes are identifiers, not numbers. Only unambiguous integer formats can
// reconstruct leading zeros without relying on a spreadsheet display engine.
export function readServicePair(codeCell, nameCell) {
  if (!codeCell || !nameCell) return null;

  let code;
  if (typeof codeCell.value === "string") {
    code = codeCell.value.trim();
  } else if (
    typeof codeCell.value === "number" &&
    Number.isSafeInteger(codeCell.value) &&
    codeCell.value >= 0
  ) {
    const format = codeCell.numFmt || "General";
    if (format === "General") {
      code = String(codeCell.value);
    } else if (/^0+$/.test(format) && format.length <= 100) {
      code = String(codeCell.value).padStart(format.length, "0");
    } else {
      return null;
    }
  } else {
    return null;
  }

  if (typeof nameCell.value !== "string") return null;
  const name = nameCell.value.trim();
  if (!/^\d+$/.test(code) || !name || /[\u0000-\u001f\u007f]/.test(name)) {
    return null;
  }
  return { code, name };
}

// UTF-16 lexical order is stable across environments and Node/ICU versions.
const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

export function makeServiceCatalog(pairs) {
  const byCode = new Map();
  for (const { code, name } of pairs) {
    if (!byCode.has(code)) byCode.set(code, new Set());
    byCode.get(code).add(name);
  }
  return [...byCode.entries()]
    .sort(([a], [b]) => compare(a, b))
    .flatMap(([code, names]) =>
      [...names].sort(compare).map((name) => ({ code, name })),
    );
}

export function serializeServiceCatalog(catalog, services) {
  const indexes = new Map(services.map((name, index) => [name, index]));
  const pairs = catalog.map(({ code, name }) => {
    const index = indexes.get(name);
    if (index === undefined)
      throw new Error(`Name not found in meta.services: ${name}`);
    return [code, index];
  });
  const servicesSha256 = createHash("sha256")
    .update(JSON.stringify(services), "utf8")
    .digest("hex");
  return JSON.stringify({ version: 1, servicesSha256, pairs });
}
