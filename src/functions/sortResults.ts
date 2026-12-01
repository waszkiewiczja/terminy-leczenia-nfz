import type { TerminRecord } from "../types";

// NFZ reports rounded, human-readable periods rather than exact dates. These
// conversions provide an approximate ordering without changing the displayed text.
const unitDays: Record<string, number> = {
  dzień: 1,
  dnia: 1,
  dni: 1,
  tydzień: 7,
  tygodnie: 7,
  tygodni: 7,
  "tydz.": 7,
  tydz: 7,
  "tyg.": 7,
  tyg: 7,
  miesiąc: 30,
  miesiące: 30,
  miesięcy: 30,
  "mies.": 30,
  mies: 30,
  rok: 365,
  lata: 365,
  lat: 365,
  "r.": 365,
};

function estimatedDays(pcus: string | null): number | null {
  if (!pcus?.trim()) return null;

  let rest = pcus.trim().toLocaleLowerCase("pl");
  let total = 0;
  const seenUnits = new Set<number>();
  while (rest) {
    const match =
      /^(\d+)\s*(dzień|dnia|dni|tydzień|tygodnie|tygodni|tydz\.?|tyg\.?|miesiące|miesiąc|miesięcy|mies\.?|rok|lata|lat|r\.)(?=\s|$)/u.exec(
        rest,
      );
    if (!match) return null;
    const days = unitDays[match[2]];
    if (seenUnits.has(days)) return null;
    seenUnits.add(days);
    total += Number(match[1]) * days;
    if (!Number.isSafeInteger(total)) return null;
    rest = rest.slice(match[0].length).trimStart();
  }
  return total;
}

const collator = new Intl.Collator("pl", {
  sensitivity: "base",
  numeric: true,
});

export function sortResults(records: TerminRecord[]): TerminRecord[] {
  return records
    .map((record) => ({ record, days: estimatedDays(record.pcus) }))
    .sort((a, b) => {
      if (a.days === null && b.days !== null) return 1;
      if (a.days !== null && b.days === null) return -1;
      if (a.days !== null && b.days !== null && a.days !== b.days)
        return a.days - b.days;

      // Place both case categories for the same facility next to each other.
      return (
        collator.compare(a.record.miasto, b.record.miasto) ||
        collator.compare(
          a.record.adres.split(";")[1] ?? "",
          b.record.adres.split(";")[1] ?? "",
        ) ||
        collator.compare(
          a.record.swiadczeniodawca,
          b.record.swiadczeniodawca,
        ) ||
        collator.compare(a.record.komorka, b.record.komorka)
      );
    })
    .map(({ record }) => record);
}
