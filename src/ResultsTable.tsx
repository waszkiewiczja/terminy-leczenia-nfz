import { useState } from "react";
import type { TerminRecord, SearchFilters } from "./types";
import { capitalizeWords, formatProviderDisplayName } from "./textFormat";
import { useT } from "./lang/LangContext";

interface ResultsTableProps {
  results: TerminRecord[];
  loading: boolean;
  filters: SearchFilters;
  hasMoreApi?: boolean;
  loadingMore?: boolean;
  apiError?: boolean;
  onLoadMore?: () => void;
}

function ExternalLinkIcon() {
  return (
    <svg
      aria-hidden="true"
      width="0.8em"
      height="0.8em"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M13 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
      <path d="M15 3h6v6M21 3 10 14" />
    </svg>
  );
}

export function ResultsStatus({
  searched,
  loading,
  loadingMore,
  results,
  apiError,
}: {
  searched: boolean;
  loading: boolean;
  loadingMore: boolean;
  results: TerminRecord[];
  apiError: boolean;
}) {
  const t = useT();
  const message = !searched
    ? ""
    : loading
      ? t.loading
      : loadingMore
        ? t.loadingMore
        : apiError
          ? t.apiError
          : results.length === 0
            ? t.noResults
            : t.resultsCount(results.length, capitalizeWords(results[0].sw));

  return (
    <div className="sr-only" role="status" aria-atomic="true">
      {message}
    </div>
  );
}

export function buildShareUrl(filters: SearchFilters): string {
  const p = new URLSearchParams();
  if (filters.swiadczenie) p.set("s", filters.swiadczenie);
  filters.wojewodztwo.forEach((w) => p.append("w", w));
  if (filters.miejscowosc) p.set("m", filters.miejscowosc);
  if (filters.szpital) p.set("p", filters.szpital);
  if (filters.dzieci) p.set("d", "1");
  if (filters.pilny) p.set("c", "2");
  const base = window.location.origin + window.location.pathname;
  return `${base}?${p.toString()}`;
}

export const ResultsTable = ({
  results,
  loading,
  filters,
  hasMoreApi = false,
  loadingMore = false,
  apiError = false,
  onLoadMore,
}: ResultsTableProps) => {
  const [copied, setCopied] = useState(false);
  const t = useT();

  const handleCopy = () => {
    navigator.clipboard.writeText(buildShareUrl(filters)).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (loading) {
    return (
      <div className="results-info">
        <span className="spinner" />
        {t.loading}
      </div>
    );
  }

  if (apiError) {
    return (
      <div className="results-info">
        {loadingMore ? (
          <>
            <span className="spinner" />
            {t.loadingMore}
          </>
        ) : (
          <>
            <p role="alert">{t.apiError}</p>
            <button className="page-btn load-more-btn" onClick={onLoadMore}>
              {t.retryResults}
            </button>
          </>
        )}
      </div>
    );
  }

  if (results.length === 0 && !hasMoreApi) {
    return <div className="results-info">{t.noResults}</div>;
  }

  const displayServiceName = capitalizeWords(
    results[0]?.sw ?? filters.swiadczenie,
  );

  return (
    <div className="results">
      <div className="results-header">
        <button className="copy-btn" onClick={handleCopy} title={t.copyTitle}>
          {copied ? t.copiedBtn : t.copyBtn}
        </button>
        <p className="results-count">
          {t.resultsCount(results.length, displayServiceName)}
        </p>
      </div>

      {/* Desktop table */}
      <div className="table-wrapper desktop-only">
        <table>
          <thead>
            <tr>
              <th>{t.thCase}</th>
              <th>{t.thFacility}</th>
              <th>{t.thQueue}</th>
              <th>{t.thUnit}</th>
              <th>{t.thAddress}</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r, i) => {
              const parts = r.adres.split(";");
              const ulica = parts[1] || "";
              const telefon = parts[2] || "";
              return (
                <tr key={i}>
                  <td
                    className={
                      r.kat === "PRZYPADEK PILNY" ? "pilny" : "stabilny"
                    }
                  >
                    {r.kat === "PRZYPADEK PILNY" ? t.urgent : t.stable}
                  </td>
                  <td>
                    <span className="facility-name">
                      {formatProviderDisplayName(r.swiadczeniodawca)}
                    </span>
                    <a
                      className="facility-link"
                      href={`https://www.google.com/search?q=${encodeURIComponent(
                        `${formatProviderDisplayName(r.swiadczeniodawca)} ${capitalizeWords(r.miasto)}`,
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Google: ${formatProviderDisplayName(r.swiadczeniodawca)}`}
                      title={`Wyszukaj: ${formatProviderDisplayName(r.swiadczeniodawca)} ${capitalizeWords(r.miasto)}`}
                    >
                      <ExternalLinkIcon />
                    </a>
                  </td>
                  <td className="termin">{r.pcus ?? t.queueMissing}</td>
                  <td>
                    {capitalizeWords(r.komorka)}
                    {r.dzieci && (
                      <span className="badge-dzieci">{t.children}</span>
                    )}
                  </td>
                  <td>
                    <a
                      className="adres-link"
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        r.miasto + (ulica ? ", " + ulica : ""),
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`Otwórz w Google Maps: ${capitalizeWords(r.miasto)}${ulica ? `, ${capitalizeWords(ulica)}` : ""}`}
                    >
                      {capitalizeWords(r.miasto)}
                      {ulica ? `, ${capitalizeWords(ulica)}` : ""}
                    </a>
                    {telefon && (
                      <div className="telefon">
                        <a
                          href={`tel:${telefon.replace(/\s/g, "")}`}
                          title={`Zadzwoń: ${telefon}`}
                        >
                          {telefon}
                        </a>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="cards-wrapper mobile-only">
        {results.map((r, i) => {
          const parts = r.adres.split(";");
          const ulica = parts[1] || "";
          const telefon = parts[2] || "";
          return (
            <div className="result-card" key={i}>
              <div className="card-termin">
                <span>{r.pcus ?? t.queueMissing}</span>
                <span
                  className={`card-badge ${
                    r.kat === "PRZYPADEK PILNY" ? "pilny" : "stabilny"
                  }`}
                >
                  {r.kat === "PRZYPADEK PILNY" ? t.urgent : t.stable}
                </span>
              </div>
              <div className="card-body">
                <div className="card-row">
                  <span className="card-label">{t.thFacility}</span>
                  <span>
                    <span className="facility-name">
                      {formatProviderDisplayName(r.swiadczeniodawca)}
                    </span>
                    <a
                      className="facility-link"
                      href={`https://www.google.com/search?q=${encodeURIComponent(
                        `${formatProviderDisplayName(r.swiadczeniodawca)} ${capitalizeWords(r.miasto)}`,
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Google: ${formatProviderDisplayName(r.swiadczeniodawca)}`}
                      title={`Google: ${formatProviderDisplayName(r.swiadczeniodawca)}`}
                    >
                      <ExternalLinkIcon />
                    </a>
                  </span>
                </div>
                <div className="card-row">
                  <span className="card-label">{t.thUnit}</span>
                  <span>
                    {capitalizeWords(r.komorka)}
                    {r.dzieci && (
                      <span className="badge-dzieci">{t.children}</span>
                    )}
                  </span>
                </div>
                <div className="card-row">
                  <span className="card-label">{t.thAddress}</span>
                  <span>
                    <a
                      className="adres-link"
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        r.miasto + (ulica ? ", " + ulica : ""),
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`Otwórz w Google Maps: ${capitalizeWords(r.miasto)}${ulica ? `, ${capitalizeWords(ulica)}` : ""}`}
                    >
                      {capitalizeWords(r.miasto)}
                      {ulica ? `, ${capitalizeWords(ulica)}` : ""}
                    </a>
                  </span>
                </div>
                {telefon && (
                  <div className="card-row">
                    <span className="card-label">{t.phone}</span>
                    <span className="telefon">
                      <a
                        href={`tel:${telefon.replace(/\s/g, "")}`}
                        title={`Zadzwoń: ${telefon}`}
                      >
                        {telefon}
                      </a>
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {(hasMoreApi || loadingMore) && (
        <div className="pagination">
          <button
            className="page-btn load-more-btn"
            onClick={onLoadMore}
            disabled={loadingMore}
          >
            {loadingMore ? (
              <>
                <span className="spinner" />
                {t.loadingMore}
              </>
            ) : (
              t.loadMore
            )}
          </button>
        </div>
      )}
    </div>
  );
};
