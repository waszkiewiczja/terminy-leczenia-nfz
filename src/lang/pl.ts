export const pl = {
  // Nav
  navTerminy: "Terminy leczenia NFZ",
  navStatystyki: "Statystyki",
  langSwitch: "EN",

  // AppTitle
  appAlt: "Logo Terminy Leczenia NFZ",
  appH1: "Aktualne Terminy Leczenia NFZ",
  appLead:
    "Sprawdź aktualne terminy leczenia NFZ w Polsce i znajdź najbliższy wolny termin wizyty lub zabiegu filtrując według województwa i świadczenia, oraz opcjonalnie miasta czy placówki.",

  // SearchForm
  labelWojewodztwo: "Województwo",
  labelSwiadczenie: "Jakiego świadczenia szukasz?",
  servicePlaceholder: "Wpisz nazwę lub numer świadczenia NFZ...",
  serviceCodesLabel: "Numer świadczenia",
  serviceCodesUnavailable:
    "Nie udało się wczytać kodów świadczeń. Możesz wyszukiwać po nazwie.",
  labelMiejscowosc: "Miejscowość (opcjonalne)",
  labelPlacowka: "Placówka (opcjonalne)",
  providersLoading: "Wczytywanie placówek dla miejscowości...",
  providersUnavailable:
    "Nie udało się wczytać placówek dla miejscowości. Odśwież stronę, aby spróbować ponownie.",
  placeholder: "Wpisz lub wybierz z listy...",
  selectProvinceFirst: "Najpierw wybierz województwo",
  requiredField: "(wymagane)",
  clearField: "Wyczyść pole",
  toggleSuggestions: "Pokaż lub ukryj podpowiedzi",
  moreSuggestions: (n: number) => `...i ${n} więcej — wpisz więcej znaków`,
  labelPilny: "Przypadek pilny (opcjonalne)",
  labelDzieci: "Świadczenia udzielane dzieciom (opcjonalne)",
  btnSearch: "Szukaj",
  btnSearching: "Szukam...",

  // ResultsTable
  loading: "Ładowanie danych...",
  noResults: "Brak wyników. Zmień kryteria wyszukiwania.",
  apiError: "Nie udało się pobrać wszystkich wyników z NFZ. Spróbuj ponownie.",
  copyBtn: "Kopiuj (udostępnij)",
  copiedBtn: "Skopiowano link",
  copyTitle: "Kopiuj wyszukiwanie - udostępnij wyniki",
  resultsCount: (n: number, name: string) =>
    `Znaleziono: ${n} wyników - ${name}`,
  thCase: "Przypadek",
  thFacility: "Placówka",
  thQueue: "Kolejka",
  queueMissing: "Brak danych",
  thUnit: "Komórka",
  thAddress: "Adres",
  urgent: "Pilny",
  stable: "Stabilny",
  children: "dzieci",
  phone: "Telefon",
  loadMore: "Załaduj więcej wyników",
  retryResults: "Ponów pobieranie",
  loadingMore: "Ładowanie...",

  // HomeContent (also used for FAQPage JSON-LD)
  homeHowTitle: "Jak sprawdzić terminy leczenia NFZ?",
  homeHowSteps: [
    "Wybierz jedno województwo, w którym chcesz się leczyć.",
    "Wpisz nazwę świadczenia, np. rezonans magnetyczny, lub kod świadczenia NFZ i wybierz je z listy podpowiedzi.",
    "Opcjonalnie zawęź wyniki do miejscowości, konkretnej placówki lub świadczeń udzielanych dzieciom. Domyślnie wyszukiwane są przypadki stabilne; zaznacz „Przypadek pilny”, aby wyszukać przypadki pilne.",
    "Kliknij „Szukaj”. Wyniki są sortowane według prognozowanego czasu oczekiwania podanego przez NFZ. Porównanie miesięcy i lat jest przybliżone, a po załadowaniu kolejnych wyników kolejność może się zmienić.",
    "Zadzwoń do wybranej placówki, aby potwierdzić termin i zapisać się do kolejki. Na większość świadczeń potrzebne jest skierowanie.",
  ],
  homeCaseTitle: "Przypadek pilny a stabilny – co to znaczy?",
  homeCaseParagraphs: [
    "Przy każdym wyniku podajemy kategorię medyczną kolejki: przypadek pilny albo przypadek stabilny. Placówki prowadzą dla nich osobne listy oczekujących, dlatego ta sama poradnia może mieć dwa różne czasy oczekiwania.",
    "Przypadek pilny dotyczy sytuacji, w których zwłoka w leczeniu może doprowadzić do szybkiego pogorszenia stanu zdrowia. Pacjenci z tej kategorii otrzymują termin wcześniej niż pacjenci stabilni.",
    "Przypadek stabilny obejmuje pozostałe sytuacje, w których leczenie można bezpiecznie zaplanować w dłuższym terminie. O kategorii decyduje się na podstawie kryteriów medycznych – lekarz kierujący może oznaczyć skierowanie jako pilne, a placówka kwalifikuje pacjenta przy zapisie.",
  ],
  homeDataTitle: "Skąd pochodzą dane i jak często są aktualizowane?",
  homeDataParagraphs: [
    "Dane o kolejkach pochodzą z publicznego API Narodowego Funduszu Zdrowia i są pobierane podczas wyszukiwania.",
    "Informacje o kolejkach przekazują do NFZ same placówki, dlatego czas oczekiwania może się zmienić. Zawsze potwierdź termin telefonicznie w wybranej placówce.",
  ],

  // Statystyka
  statTitle: "Statystyki świadczeń NFZ",
  statDesc:
    "Przeglądaj dane statystyczne dotyczące hospitalizacji. Liczbę pacjentów, strukturę według płci, wieku, trybu przyjęcia, rozpoznań ICD-10.",
  statNoData: "Nie znaleziono danych statystycznych dla tego świadczenia.",
  statIndexError: "Błąd pobierania indeksu tabel",
  statCopyTitle: "Kopiuj link do aktualnych statystyk",
  statCopy: "Kopiuj",
  statCopied: "Skopiowano",
  statLoadingIndex: "Pobieranie dostępnych tabel statystycznych…",
  statYear: "Rok:",
};
