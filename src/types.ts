export interface TerminRecord {
  sw: string; // Nazwa świadczenia
  kat: string; // Kategoria medyczna (PRZYPADEK PILNY / STABILNY)
  kod_sw: string; // Kod świadczenia
  swiadczeniodawca: string;
  komorka: string; // Nazwa komórki
  adres: string; // pełny adres: MIASTO;ULICA;TELEFON
  miasto: string;
  dzieci: boolean;
  oczekujacy: number;
  skresleni: number;
  pcus: string | null; // Prognozowany czas podany przez NFZ, bez przeliczania jednostek
  data_info: string;
}

export interface Meta {
  wojewodztwa: string[];
  services: string[];
  cities: Record<string, string[]>;
  allCities: string[];
  providers: Record<string, string[]>;
  allProviders: string[];
}

export interface SearchFilters {
  dzieci: boolean;
  pilny: boolean;
  swiadczenie: string;
  wojewodztwo: string[];
  miejscowosc: string;
  szpital: string;
}

export interface QueueAttributes {
  case: number;
  benefit: string | null;
  provider: string | null;
  place: string | null;
  address: string | null;
  locality: string | null;
  phone: string | null;
  "benefits-for-children": string | null;
  "age-range": string | null;
  statistics?: {
    "provider-data"?: {
      awaiting: number;
      removed: number;
      "average-period"?: number | null;
      update: string;
    } | null;
    "computed-data"?: {
      "average-period"?: number | null;
      update?: string | null;
    } | null;
  } | null;
  dates: {
    applicable: boolean;
    pcus: string | null;
    "date-situation-as-at": string | null;
  } | null;
}

export interface QueueEntry {
  type: string;
  id: string;
  attributes: QueueAttributes;
}
