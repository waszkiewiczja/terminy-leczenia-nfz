import { getProvinceCode } from "../api/nfzApi";
import type { FetchQueuesParams } from "../api/nfzApi";
import type { SearchFilters } from "../types";

export function buildCombos(filters: SearchFilters): FetchQueuesParams[] {
  const result: FetchQueuesParams[] = [];
  for (const woj of filters.wojewodztwo) {
    const code = getProvinceCode(woj);
    if (!code) continue;
    result.push({
      caseType: filters.pilny ? 2 : 1,
      province: code,
      benefit: filters.swiadczenie,
      locality: filters.miejscowosc || undefined,
      provider: filters.szpital || undefined,
    });
  }
  return result;
}
