import type { pl } from "./pl";

export const en: typeof pl = {
  // Nav
  navTerminy: "NFZ Treatment Dates",
  navStatystyki: "Statistics",
  langSwitch: "PL",

  // AppTitle
  appAlt: "NFZ Treatment Dates logo",
  appH1: "Current NFZ Treatment Dates",
  appLead:
    "Check current NFZ treatment dates in Poland and find the nearest available appointment or procedure by service, province, city, or facility.",

  // SearchForm
  labelWojewodztwo: "Province",
  labelSwiadczenie: "What service are you looking for?",
  servicePlaceholder: "Type a service name or NFZ service code...",
  serviceCodesLabel: "NFZ codes",
  serviceCodesUnavailable:
    "Service codes could not be loaded. You can search by name.",
  labelMiejscowosc: "City (optional)",
  labelPlacowka: "Facility (optional)",
  providersLoading: "Loading facilities for the selected city...",
  providersUnavailable:
    "Facilities for the selected city could not be loaded. Refresh the page to try again.",
  placeholder: "Type or select from list...",
  selectProvinceFirst: "Select a province first",
  requiredField: "(required)",
  clearField: "Clear field",
  toggleSuggestions: "Show or hide suggestions",
  moreSuggestions: (n: number) => `...and ${n} more — type more characters`,
  labelPilny: "Urgent case",
  labelDzieci: "Services for children (optional)",
  btnSearch: "Search",
  btnSearching: "Searching...",

  // ResultsTable
  loading: "Loading...",
  noResults: "No results found. Try different search criteria.",
  apiError: "Not all NFZ results could be loaded. Please try again.",
  copyBtn: "Copy",
  copiedBtn: "Copied!",
  copyTitle: "Copy results link",
  resultsCount: (n: number, name: string) => `Found: ${n} results – ${name}`,
  thCase: "Case",
  thFacility: "Facility",
  thQueue: "Estimated waiting time",
  queueMissing: "No data",
  thUnit: "Unit",
  thAddress: "Address",
  urgent: "Urgent",
  stable: "Stable",
  children: "children",
  phone: "Phone",
  loadMore: "Load more results",
  retryResults: "Retry",
  loadingMore: "Loading...",

  // HomeContent (also used for FAQPage JSON-LD)
  homeHowTitle: "How to check NFZ treatment dates?",
  homeHowSteps: [
    "Select one province where you want to be treated.",
    "Type a service name, e.g. magnetic resonance imaging (rezonans magnetyczny), or an NFZ service code and pick a service from the suggestions.",
    "Optionally narrow the results down to a city, a specific facility or services for children. Stable cases are searched by default; select “Urgent case” to search for urgent cases.",
    "Click “Search”. Results are sorted by the NFZ estimated waiting time. Comparisons involving months and years are approximate, and the order may change when more results are loaded.",
    "Call the selected facility to confirm the date and join the queue. Most services require a referral.",
  ],
  homeCaseTitle: "Urgent vs. stable case – what does it mean?",
  homeCaseParagraphs: [
    "Each result shows the medical category of the queue: urgent case or stable case. Facilities keep separate waiting lists for them, so the same clinic may have two different waiting times.",
    "An urgent case applies when a delay in treatment could lead to a rapid deterioration of health. Patients in this category get an appointment earlier than stable patients.",
    "A stable case covers all other situations where treatment can safely be scheduled for a later date. The category is based on medical criteria – the referring doctor may mark the referral as urgent, and the facility qualifies the patient at registration.",
  ],
  homeDataTitle: "Where does the data come from and how often is it updated?",
  homeDataParagraphs: [
    "Queue data comes from the public National Health Fund (NFZ) API and is fetched during a search through a proxy server.",
    "The lists of services, cities and facilities used in suggestions are updated automatically once a week based on files published by NFZ at terminyleczenia.nfz.gov.pl.",
    "Queue information is reported to NFZ by the facilities themselves, so waiting times may change. Always confirm the date by phone with the selected facility before your visit.",
  ],

  // Statystyka
  statTitle: "NFZ Service Statistics",
  statDesc:
    "Browse hospitalisation statistics: number of patients and breakdown by gender, age, admission mode and ICD-10 diagnoses.",
  statNoData: "No statistical data found for this service.",
  statIndexError: "Failed to load the table index",
  statCopyTitle: "Copy link to current statistics",
  statCopy: "Copy",
  statCopied: "Copied",
  statLoadingIndex: "Loading available statistical tables…",
  statYear: "Year:",
};
