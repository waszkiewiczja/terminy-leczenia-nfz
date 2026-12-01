import type { TerminRecord } from "../types";

export function sortResults(records: TerminRecord[]): TerminRecord[] {
  // PCUS is a human-readable estimate, not a sortable duration. Preserve
  // the order returned by each NFZ query, including when pages are appended.
  return [...records];
}
