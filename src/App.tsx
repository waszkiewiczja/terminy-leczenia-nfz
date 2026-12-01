import { useState, useEffect, useCallback, useRef } from "react";
import type { Meta, TerminRecord, SearchFilters } from "./types";
import { AppTitle } from "./AppTitle";
import { SearchForm } from "./SearchForm";
import { ResultsStatus, ResultsTable } from "./ResultsTable";
import { HomeContent } from "./HomeContent";
import { mapQueueToRecord } from "./functions/mapQueueToRecord";
import { filtersFromParams } from "./functions/filtersFromParams";
import { sortResults } from "./functions/sortResults";
import { fetchQueuesPage, getProvinceCode } from "./api/nfzApi";
import type { FetchQueuesParams } from "./api/nfzApi";
import "./App.css";

const EMPTY_FILTERS: SearchFilters = {
  dzieci: false,
  swiadczenie: "",
  wojewodztwo: [],
  miejscowosc: "",
  szpital: "",
};

// Same order as in public/dane/meta.json so SSR and the first client render match.
const INITIAL_META: Meta = {
  wojewodztwa: [
    "DOLNOŚLĄSKIE",
    "KUJAWSKO-POMORSKIE",
    "LUBELSKIE",
    "LUBUSKIE",
    "MAZOWIECKIE",
    "MAŁOPOLSKIE",
    "OPOLSKIE",
    "PODKARPACKIE",
    "PODLASKIE",
    "POMORSKIE",
    "WARMIŃSKO-MAZURSKIE",
    "WIELKOPOLSKIE",
    "ZACHODNIOPOMORSKIE",
    "ŁÓDZKIE",
    "ŚLĄSKIE",
    "ŚWIĘTOKRZYSKIE",
  ],
  services: [],
  cities: {},
  allCities: [],
  providers: {},
  allProviders: [],
};

type ComboState = { params: FetchQueuesParams; page: number; hasMore: boolean };

function buildCombos(filters: SearchFilters): FetchQueuesParams[] {
  const result: FetchQueuesParams[] = [];
  for (const woj of filters.wojewodztwo) {
    const code = getProvinceCode(woj);
    if (!code) continue;
    for (const caseType of [1, 2]) {
      result.push({
        caseType,
        province: code,
        benefit: filters.swiadczenie,
        locality: filters.miejscowosc || undefined,
        provider: filters.szpital || undefined,
      });
    }
  }
  return result;
}

function toTitleCase(value: string): string {
  return value
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function setMetaTag(
  attr: "name" | "property",
  key: string,
  value: string,
): void {
  if (typeof document === "undefined") return;
  const selector = `meta[${attr}="${key}"]`;
  const tag = document.querySelector<HTMLMetaElement>(selector);
  if (tag) {
    tag.setAttribute("content", value);
  }
}

function App() {
  const [meta, setMeta] = useState<Meta>(INITIAL_META);
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_FILTERS);
  const [paramsLoaded, setParamsLoaded] = useState(false);
  const [results, setResults] = useState<TerminRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMoreApi, setHasMoreApi] = useState(false);
  const [apiError, setApiError] = useState(false);
  const [searched, setSearched] = useState(false);
  const autoSearchDone = useRef(false);
  const combosRef = useRef<ComboState[]>([]);

  function filterRecord(record: TerminRecord, f: SearchFilters): boolean {
    if (f.dzieci && !record.dzieci) return false;
    return true;
  }

  async function fetchPage(
    combos: ComboState[],
    f: SearchFilters,
  ): Promise<{
    records: TerminRecord[];
    updatedCombos: ComboState[];
    failed: boolean;
  }> {
    const fetches = combos
      .filter((c) => c.hasMore)
      .map((c) =>
        fetchQueuesPage(c.params, c.page)
          .then((res) => ({ combo: c, res, failed: false }))
          .catch(() => ({ combo: c, res: null, failed: true })),
      );

    const settled = await Promise.all(fetches);
    const records: TerminRecord[] = [];

    const updatedCombos = combos.map((c) => {
      const found = settled.find((s) => s.combo === c);
      if (!found) return c;
      if (!found.res) return c;
      for (const entry of found.res.entries) {
        const record = mapQueueToRecord(entry);
        if (filterRecord(record, f)) records.push(record);
      }
      return { ...c, page: c.page + 1, hasMore: found.res.hasMore };
    });

    return {
      records,
      updatedCombos,
      failed: settled.some((item) => item.failed),
    };
  }

  const search = useCallback(async () => {
    if (!filters.swiadczenie || filters.wojewodztwo.length !== 1) return;

    setLoading(true);
    setSearched(true);
    setResults([]);
    setHasMoreApi(false);
    setApiError(false);

    const initialCombos: ComboState[] = buildCombos(filters).map((params) => ({
      params,
      page: 1,
      hasMore: true,
    }));

    const { records, updatedCombos, failed } = await fetchPage(
      initialCombos,
      filters,
    );
    combosRef.current = updatedCombos;

    setResults(sortResults(records));
    setHasMoreApi(updatedCombos.some((c) => c.hasMore));
    setApiError(failed);
    setLoading(false);
  }, [filters]);

  const loadMore = useCallback(async () => {
    setLoadingMore(true);
    const { records, updatedCombos, failed } = await fetchPage(
      combosRef.current,
      filters,
    );
    combosRef.current = updatedCombos;
    setResults((prev) => sortResults([...prev, ...records]));
    setHasMoreApi(updatedCombos.some((c) => c.hasMore));
    setApiError(failed);
    setLoadingMore(false);
  }, [filters]);

  useEffect(() => {
    let cancelled = false;
    fetch(`${import.meta.env.BASE_URL}dane/meta.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<Meta>;
      })
      .then((data) => {
        if (!cancelled) setMeta(data);
      })
      .catch((e) => console.error("Failed to load meta.json", e));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const initialFilters = filtersFromParams();
    if (initialFilters) setFilters(initialFilters);
    setParamsLoaded(true);
  }, []);

  useEffect(() => {
    if (paramsLoaded && filtersFromParams() && !autoSearchDone.current) {
      autoSearchDone.current = true;
      search();
    }
  }, [paramsLoaded, search]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    const service = params.get("s")?.trim() ?? "";
    const province = params.get("w")?.trim() ?? "";

    if (!service) return;

    const parts = [toTitleCase(service)];
    if (province) parts.push(toTitleCase(province));

    const dynamicTitle = `${parts.join(" ")} - Terminy Leczenia NFZ`;
    document.title = dynamicTitle;

    setMetaTag("property", "og:title", dynamicTitle);
    setMetaTag("name", "twitter:title", dynamicTitle);
  }, []);

  return (
    <main className="app">
      <AppTitle />
      <SearchForm
        meta={meta}
        filters={filters}
        onFiltersChange={setFilters}
        onSearch={search}
        loading={loading}
      />
      <ResultsStatus
        searched={searched}
        loading={loading}
        loadingMore={loadingMore}
        results={results}
        apiError={apiError}
      />
      {searched && (
        <ResultsTable
          results={results}
          loading={loading}
          filters={filters}
          hasMoreApi={hasMoreApi}
          loadingMore={loadingMore}
          apiError={apiError}
          onLoadMore={loadMore}
        />
      )}
      <HomeContent />
    </main>
  );
}

export default App;
