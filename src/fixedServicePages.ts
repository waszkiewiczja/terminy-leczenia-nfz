export interface FixedServicePage {
  path: string;
  service: string;
  name: string;
  title: string;
  howTitle: string;
  dataTitle: string;
  lead: string;
  seoTitle: string;
  description: string;
}

export const fixedServicePages: FixedServicePage[] = [
  {
    path: "/rezonans-magnetyczny",
    service: "REZONANS MAGNETYCZNY",
    name: "Rezonans magnetyczny",
    title: "Rezonans magnetyczny na NFZ – terminy",
    howTitle: "Jak sprawdzić terminy rezonansu magnetycznego na NFZ?",
    dataTitle:
      "Skąd pochodzą dane o rezonansie magnetycznym i jak często są aktualizowane?",
    lead: "Sprawdź terminy rezonansu magnetycznego na NFZ. Wybierz województwo i opcjonalnie zawęź wyniki do miejscowości lub placówki.",
    seoTitle: "Rezonans magnetyczny na NFZ – terminy i kolejki",
    description:
      "Sprawdź terminy rezonansu magnetycznego na NFZ. Wybierz województwo i porównaj czas oczekiwania w placówkach na podstawie danych NFZ.",
  },
  {
    path: "/kolonoskopia",
    service: "KOLONOSKOPIA",
    name: "Kolonoskopia",
    title: "Kolonoskopia na NFZ – terminy",
    howTitle: "Jak sprawdzić terminy kolonoskopii na NFZ?",
    dataTitle:
      "Skąd pochodzą dane o kolonoskopii i jak często są aktualizowane?",
    lead: "Sprawdź terminy kolonoskopii na NFZ. Wybierz województwo i opcjonalnie zawęź wyniki do miejscowości lub placówki.",
    seoTitle: "Kolonoskopia na NFZ – terminy i kolejki",
    description:
      "Sprawdź terminy kolonoskopii na NFZ. Wybierz województwo i porównaj czas oczekiwania w placówkach na podstawie danych NFZ.",
  },
  {
    path: "/gastroskopia",
    service: "GASTROSKOPIA",
    name: "Gastroskopia",
    title: "Gastroskopia na NFZ – terminy",
    howTitle: "Jak sprawdzić terminy gastroskopii na NFZ?",
    dataTitle:
      "Skąd pochodzą dane o gastroskopii i jak często są aktualizowane?",
    lead: "Sprawdź terminy gastroskopii na NFZ. Wybierz województwo i opcjonalnie zawęź wyniki do miejscowości lub placówki.",
    seoTitle: "Gastroskopia na NFZ – terminy i kolejki",
    description:
      "Sprawdź terminy gastroskopii na NFZ. Wybierz województwo i porównaj czas oczekiwania w placówkach na podstawie danych NFZ.",
  },
];
