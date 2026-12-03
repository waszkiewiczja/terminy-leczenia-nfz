import { useEffect, useId, useState } from "react";
import type { Meta, SearchFilters } from "./types";
import Autocomplete from "./Autocomplete";
import { capitalizeWords, formatProviderDisplayName } from "./textFormat";
import { useLang, useT } from "./lang/LangContext";
import { trackSearch } from "./analytics";

const EN_PROVINCE_NAMES: Record<string, string> = {
  DOLNOŚLĄSKIE: "Lower Silesian",
  "KUJAWSKO-POMORSKIE": "Kuyavian-Pomeranian",
  LUBELSKIE: "Lublin",
  LUBUSKIE: "Lubusz",
  ŁÓDZKIE: "Łódź",
  MAŁOPOLSKIE: "Lesser Poland",
  MAZOWIECKIE: "Masovian",
  OPOLSKIE: "Opole",
  PODKARPACKIE: "Subcarpathian",
  PODLASKIE: "Podlaskie",
  POMORSKIE: "Pomeranian",
  ŚLĄSKIE: "Silesian",
  ŚWIĘTOKRZYSKIE: "Holy Cross",
  "WARMIŃSKO-MAZURSKIE": "Warmian-Masurian",
  WIELKOPOLSKIE: "Greater Poland",
  ZACHODNIOPOMORSKIE: "West Pomeranian",
};

function formatProvinceName(name: string, lang: "pl" | "en"): string {
  if (lang === "en") {
    return EN_PROVINCE_NAMES[name] ?? capitalizeWords(name);
  }
  return capitalizeWords(name);
}

export interface SearchFormProps {
  meta: Meta;
  filters: SearchFilters;
  onFiltersChange: (filters: SearchFilters) => void;
  onSearch: () => void;
  loading: boolean;
  serviceCodes?: Record<string, string[]>;
  fixedService?: boolean;
}

type LoadedCodes = {
  services: string[];
  codes: Record<string, string[]>;
  failed: boolean;
};

type ProvidersByCity = Record<string, Record<string, string[]>>;

async function loadServiceCodes(
  services: string[],
  signal: AbortSignal,
): Promise<Record<string, string[]>> {
  const response = await fetch(
    `${import.meta.env.BASE_URL}dane/service-codes.json`,
    {
      signal,
    },
  );
  if (!response.ok) throw new Error("Service catalog unavailable");
  const catalog: unknown = await response.json();
  if (!catalog || typeof catalog !== "object")
    throw new Error("Invalid catalog");
  const { version, servicesSha256, pairs } = catalog as Record<string, unknown>;
  if (
    version !== 1 ||
    typeof servicesSha256 !== "string" ||
    !Array.isArray(pairs)
  ) {
    throw new Error("Invalid catalog");
  }
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify(services)),
  );
  const actualHash = Array.from(new Uint8Array(hash), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  if (actualHash !== servicesSha256) throw new Error("Catalog mismatch");

  const codes: Record<string, string[]> = Object.create(null);
  for (const pair of pairs) {
    if (
      !Array.isArray(pair) ||
      pair.length !== 2 ||
      typeof pair[0] !== "string" ||
      !/^\d+$/.test(pair[0]) ||
      !Number.isInteger(pair[1]) ||
      pair[1] < 0 ||
      pair[1] >= services.length
    ) {
      throw new Error("Invalid catalog pair");
    }
    const name = services[pair[1]];
    (codes[name] ??= []).push(pair[0]);
  }
  return codes;
}

export const SearchForm = ({
  meta,
  filters,
  onFiltersChange,
  onSearch,
  loading,
  serviceCodes,
  fixedService = false,
}: SearchFormProps) => {
  const lang = useLang();
  const t = useT();
  const provinceName = useId();
  const serviceHintId = useId();
  const providerHintId = useId();
  const [loadedCodes, setLoadedCodes] = useState<LoadedCodes | null>(null);
  const [providersByCity, setProvidersByCity] =
    useState<ProvidersByCity | null>(null);
  const [providersFailed, setProvidersFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${import.meta.env.BASE_URL}dane/providers-by-city.json`, {
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error("Provider catalog unavailable");
        return response.json() as Promise<ProvidersByCity>;
      })
      .then((data) => {
        if (!controller.signal.aborted) setProvidersByCity(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setProvidersFailed(true);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (fixedService || serviceCodes || !meta.services.length) return;
    const controller = new AbortController();
    const services = meta.services;
    loadServiceCodes(services, controller.signal)
      .then((codes) => {
        if (!controller.signal.aborted)
          setLoadedCodes({ services, codes, failed: false });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setLoadedCodes({ services, codes: {}, failed: true });
      });
    return () => controller.abort();
  }, [fixedService, meta.services, serviceCodes]);

  const currentLoadedCodes =
    loadedCodes?.services === meta.services ? loadedCodes : null;
  const codes = serviceCodes ?? currentLoadedCodes?.codes ?? {};
  const serviceCodesFailed = !serviceCodes && currentLoadedCodes?.failed;
  const update = (patch: Partial<SearchFilters>) => {
    onFiltersChange({ ...filters, ...patch });
  };
  const hasSelectedProvince = filters.wojewodztwo.length === 1;

  const cities =
    filters.wojewodztwo.length === 1
      ? [
          ...new Set(filters.wojewodztwo.flatMap((w) => meta.cities[w] || [])),
        ].sort()
      : meta.allCities;

  const providersList =
    filters.wojewodztwo.length === 1 && filters.miejscowosc
      ? (providersByCity?.[filters.wojewodztwo[0]]?.[filters.miejscowosc] ?? [])
      : filters.wojewodztwo.length === 1
        ? [
            ...new Set(
              filters.wojewodztwo.flatMap((w) => meta.providers[w] || []),
            ),
          ].sort()
        : meta.allProviders;

  return (
    <form
      className="search-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (loading || !filters.swiadczenie || filters.wojewodztwo.length !== 1)
          return;
        trackSearch(filters, meta);
        onSearch();
      }}
    >
      <div className="form-row">
        <fieldset className="form-group province-group">
          <legend>
            {t.labelWojewodztwo}
            <span className="required-asterisk" aria-hidden="true">
              {" "}
              *
            </span>
            <span className="sr-only"> {t.requiredField}</span>
          </legend>
          <div className="woj-radios">
            {meta.wojewodztwa.map((w) => (
              <label key={w} className="woj-radio">
                <input
                  type="radio"
                  name={provinceName}
                  required
                  checked={
                    filters.wojewodztwo.length === 1 &&
                    filters.wojewodztwo[0] === w
                  }
                  onChange={() =>
                    update({ wojewodztwo: [w], miejscowosc: "", szpital: "" })
                  }
                />
                {formatProvinceName(w, lang)}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="form-row">
        <div>
          {fixedService ? (
            <div className="autocomplete">
              <label htmlFor={serviceHintId}>{t.labelSwiadczenie}</label>
              <div className="autocomplete-input-wrap">
                <input
                  id={serviceHintId}
                  type="text"
                  value={capitalizeWords(filters.swiadczenie)}
                  readOnly
                />
              </div>
            </div>
          ) : (
            <Autocomplete
              required
              label={
                <>
                  {t.labelSwiadczenie}
                  <span className="required-asterisk" aria-hidden="true">
                    {" "}
                    *
                  </span>
                  <span className="sr-only"> {t.requiredField}</span>
                </>
              }
              options={meta.services}
              value={filters.swiadczenie}
              onChange={(v) => update({ swiadczenie: v })}
              placeholder={t.servicePlaceholder}
              describedBy={serviceCodesFailed ? serviceHintId : undefined}
              displayTransform={capitalizeWords}
              matchesOption={(name, query) =>
                name.toLowerCase().includes(query.toLowerCase()) ||
                (codes[name] ?? []).some((code) => code.includes(query))
              }
              getOptionDescription={(name) =>
                codes[name]?.length
                  ? `${t.serviceCodesLabel}: ${codes[name].join(", ")}`
                  : null
              }
            />
          )}
          {!fixedService && serviceCodesFailed && (
            <p id={serviceHintId} className="form-hint">
              {t.serviceCodesUnavailable}
            </p>
          )}
        </div>
      </div>

      <div className="form-row">
        <Autocomplete
          key={filters.wojewodztwo.join(",")}
          label={t.labelMiejscowosc}
          options={cities}
          value={filters.miejscowosc}
          onChange={(v) =>
            update({
              miejscowosc: v,
              ...(v !== filters.miejscowosc ? { szpital: "" } : {}),
            })
          }
          disabled={!hasSelectedProvince}
          placeholder={
            hasSelectedProvince ? t.placeholder : t.selectProvinceFirst
          }
          displayTransform={capitalizeWords}
        />
      </div>

      <div className="form-row">
        <div>
          <Autocomplete
            key={JSON.stringify([filters.wojewodztwo, filters.miejscowosc])}
            label={t.labelPlacowka}
            options={providersList}
            value={filters.szpital}
            onChange={(v) => update({ szpital: v })}
            disabled={
              !hasSelectedProvince ||
              (Boolean(filters.miejscowosc) && !providersByCity)
            }
            describedBy={
              filters.miejscowosc && !providersByCity
                ? providerHintId
                : undefined
            }
            placeholder={
              hasSelectedProvince ? t.placeholder : t.selectProvinceFirst
            }
            displayTransform={formatProviderDisplayName}
          />
          {filters.miejscowosc && !providersByCity && (
            <p id={providerHintId} className="form-hint" role="status">
              {providersFailed ? t.providersUnavailable : t.providersLoading}
            </p>
          )}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group checkbox-group">
          <label>
            <input
              type="checkbox"
              checked={filters.pilny}
              onChange={(e) => update({ pilny: e.target.checked })}
            />
            {t.labelPilny}
          </label>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group checkbox-group">
          <label>
            <input
              type="checkbox"
              checked={filters.dzieci}
              onChange={(e) => update({ dzieci: e.target.checked })}
            />
            {t.labelDzieci}
          </label>
        </div>
      </div>

      <button
        type="submit"
        className="btn-search"
        disabled={
          loading || !filters.swiadczenie || filters.wojewodztwo.length !== 1
        }
      >
        {loading ? t.btnSearching : t.btnSearch}
      </button>
    </form>
  );
};
