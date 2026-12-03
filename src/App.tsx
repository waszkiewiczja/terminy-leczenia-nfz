import { useState, useEffect, useCallback, useRef } from "react";
import type { Meta, TerminRecord, SearchFilters } from "./types";
import { AppTitle } from "./AppTitle";
import { SearchForm } from "./SearchForm";
import { ResultsStatus, ResultsTable } from "./ResultsTable";
import { HomeContent } from "./HomeContent";
import { filtersFromParams } from "./functions/filtersFromParams";
import { sortResults } from "./functions/sortResults";
import { buildCombos } from "./functions/buildCombos";
import { fetchPage } from "./functions/fetchPage";
import type { ComboState } from "./functions/fetchPage";
import { INITIAL_META } from "./functions/initialMeta";
import { setMetaTag } from "./functions/setMetaTag";
import { toTitleCase } from "./functions/toTitleCase";
import type { FixedServicePage } from "./fixedServicePages.ts";
import "./App.css";

const EMPTY_FILTERS: SearchFilters = {
  dzieci: false,
  pilny: false,
  swiadczenie: "",
  wojewodztwo: [],
  miejscowosc: "",
  szpital: "",
};

function App({ fixedPage }: { fixedPage?: FixedServicePage }) {
  const fixedService = fixedPage?.service;
  const [meta, setMeta] = useState<Meta>(INITIAL_META);
  const [filters, setFilters] = useState<SearchFilters>(() => ({
    ...EMPTY_FILTERS,
    swiadczenie: fixedService ?? "",
  }));
  const [paramsLoaded, setParamsLoaded] = useState(false);
  const [results, setResults] = useState<TerminRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMoreApi, setHasMoreApi] = useState(false);
  const [apiError, setApiError] = useState(false);
  const [searched, setSearched] = useState(false);
  const autoSearchDone = useRef(false);
  const combosRef = useRef<ComboState[]>([]);
  const searchFiltersRef = useRef<SearchFilters | null>(null);
  const searchIdRef = useRef(0);

  const search = useCallback(async () => {
    if (!filters.swiadczenie || filters.wojewodztwo.length !== 1) return;

    const searchId = ++searchIdRef.current;
    searchFiltersRef.current = filters;
    setLoading(true);
    setLoadingMore(false);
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
    if (searchId !== searchIdRef.current) return;
    combosRef.current = updatedCombos;

    setResults(sortResults(records));
    setHasMoreApi(updatedCombos.some((c) => c.hasMore));
    setApiError(failed);
    setLoading(false);
  }, [filters]);

  const loadMore = useCallback(async () => {
    const searchFilters = searchFiltersRef.current;
    if (!searchFilters) return;
    const searchId = searchIdRef.current;
    setLoadingMore(true);
    const { records, updatedCombos, failed } = await fetchPage(
      combosRef.current,
      searchFilters,
    );
    if (searchId !== searchIdRef.current) return;
    combosRef.current = updatedCombos;
    setResults((prev) => sortResults([...prev, ...records]));
    setHasMoreApi(updatedCombos.some((c) => c.hasMore));
    setApiError(failed);
    setLoadingMore(false);
  }, []);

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
    const initialFilters = filtersFromParams(fixedService);
    if (initialFilters) setFilters(initialFilters);
    setParamsLoaded(true);
  }, [fixedService]);

  useEffect(() => {
    const initialFilters = filtersFromParams(fixedService);
    if (
      paramsLoaded &&
      initialFilters?.wojewodztwo.length === 1 &&
      filters.wojewodztwo.length === 1 &&
      !autoSearchDone.current
    ) {
      autoSearchDone.current = true;
      search();
    }
  }, [fixedService, filters.wojewodztwo, paramsLoaded, search]);

  useEffect(() => {
    if (typeof window === "undefined" || fixedService) return;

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
  }, [fixedService]);

  return (
    <main className="app">
      <AppTitle title={fixedPage?.title} lead={fixedPage?.lead} />
      <SearchForm
        meta={meta}
        filters={filters}
        onFiltersChange={setFilters}
        onSearch={search}
        loading={loading}
        fixedService={Boolean(fixedService)}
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
          filters={searchFiltersRef.current ?? filters}
          hasMoreApi={hasMoreApi}
          loadingMore={loadingMore}
          apiError={apiError}
          onLoadMore={loadMore}
        />
      )}
      <HomeContent
        fixedServiceName={fixedPage?.name}
        howTitle={fixedPage?.howTitle}
        dataTitle={fixedPage?.dataTitle}
      />
    </main>
  );
}

export default App;
