import type { SearchFilters, TerminRecord } from "../types";

export function filterRecord(record: TerminRecord, f: SearchFilters): boolean {
  if (f.dzieci && !record.dzieci) return false;
  return true;
}
