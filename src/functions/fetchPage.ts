import { fetchQueuesPage } from "../api/nfzApi";
import type { FetchQueuesParams } from "../api/nfzApi";
import type { SearchFilters, TerminRecord } from "../types";
import { filterRecord } from "./filterRecord";
import { mapQueueToRecord } from "./mapQueueToRecord";

export type ComboState = {
  params: FetchQueuesParams;
  page: number;
  hasMore: boolean;
  pending?: Awaited<ReturnType<typeof fetchQueuesPage>>;
};

export async function fetchPage(
  combos: ComboState[],
  f: SearchFilters,
): Promise<{
  records: TerminRecord[];
  updatedCombos: ComboState[];
  failed: boolean;
}> {
  const fetches = combos
    .filter((c) => c.hasMore && !c.pending)
    .map((c) =>
      fetchQueuesPage(c.params, c.page)
        .then((res) => ({ combo: c, res }))
        .catch(() => ({ combo: c, res: null })),
    );

  const settled = await Promise.all(fetches);
  const pendingCombos = combos.map((c) => {
    const found = settled.find((s) => s.combo === c);
    return found?.res ? { ...c, pending: found.res } : c;
  });
  const failed = pendingCombos.some((c) => c.hasMore && !c.pending);
  if (failed) return { records: [], updatedCombos: pendingCombos, failed };

  const records: TerminRecord[] = [];
  const updatedCombos = pendingCombos.map((c) => {
    if (!c.pending) return c;
    for (const entry of c.pending.entries) {
      const record = mapQueueToRecord(entry);
      if (filterRecord(record, f)) records.push(record);
    }
    return {
      ...c,
      page: c.page + 1,
      hasMore: c.pending.hasMore,
      pending: undefined,
    };
  });

  return { records, updatedCombos, failed };
}
