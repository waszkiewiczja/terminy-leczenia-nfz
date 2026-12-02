import type { Meta } from "../types";

// Same order as in public/dane/meta.json so SSR and the first client render match.
export const INITIAL_META: Meta = {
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
