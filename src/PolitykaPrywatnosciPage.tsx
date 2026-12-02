import "./LegalPage.css";

export function PolitykaPrywatnosciPage() {
  return (
    <main className="legal-page">
      <article>
        <h1>Polityka prywatności serwisu terminy-leczenia-nfz.pl</h1>
        <p className="legal-updated">Data ostatniej aktualizacji: 02.12.2026</p>

        <h2>1. Administrator danych</h2>
        <p>
          Administratorem danych osobowych przetwarzanych w związku z
          korzystaniem z Serwisu jest podmiot prowadzący serwis
          terminy-leczenia-nfz.pl (dalej: Administrator).
        </p>

        <h2>2. Zakres przetwarzanych danych</h2>
        <p>
          Serwis służy do wyszukiwania publicznie dostępnych informacji o
          terminach leczenia i co do zasady nie wymaga zakładania konta.
        </p>
        <p>W związku z korzystaniem z Serwisu mogą być przetwarzane:</p>
        <ul>
          <li>dane techniczne urządzenia i przeglądarki,</li>
          <li>adres IP i znaczniki czasu zapytań,</li>
          <li>dane podawane w formularzu wyszukiwania.</li>
        </ul>

        <h2>3. Cele i podstawy przetwarzania</h2>
        <p>Dane są przetwarzane w celu:</p>
        <ul>
          <li>
            świadczenia usługi drogą elektroniczną i zapewnienia działania
            Serwisu,
          </li>
          <li>zapewnienia bezpieczeństwa i przeciwdziałania nadużyciom,</li>
          <li>obsługi zapytań i korespondencji od Użytkowników.</li>
          <li>
            analizy korzystania z Serwisu, jeżeli Użytkownik wyrazi na to zgodę.
          </li>
        </ul>
        <p>
          Podstawa prawna przetwarzania to art. 6 ust. 1 lit. b i f RODO
          (niezbędność do wykonania usługi oraz prawnie uzasadniony interes
          Administratora), a w przypadku opcjonalnej analityki art. 6 ust. 1
          lit. a RODO (zgoda).
        </p>

        <h2>4. Odbiorcy danych</h2>
        <p>
          Dane mogą być powierzane dostawcom usług technicznych (np. hosting,
          infrastruktura IT), w zakresie niezbędnym do utrzymania Serwisu. W
          przypadku zgody na analitykę dane otrzymuje również dostawca Google
          Analytics; przetwarzanie może obejmować transfer danych poza EOG.
        </p>
        <p>
          Zapytania o kolejki są przekazywane przez usługę Vercel do API NFZ.
          Obejmują wybrane świadczenie i pozostałe filtry, które mogą ujawniać
          informacje o zdrowiu. Dostawca infrastruktury może przetwarzać dane
          techniczne, w tym adres IP i adres zapytania.
        </p>

        <h2>5. Okres przechowywania danych</h2>
        <p>
          Dane są przechowywane przez okres niezbędny do realizacji celów, o
          których mowa powyżej, a w przypadku roszczeń przez okres wynikający z
          przepisów prawa. Okres przechowywania danych zdarzeń analitycznych
          zależy od ustawień usługi Google Analytics.
        </p>

        <h2>6. Pliki cookie</h2>
        <p>
          Po wyrażeniu zgody Serwis używa Google Analytics 4 do pomiaru odsłon i
          wyszukiwań, w tym wybranego świadczenia, województw, miejscowości,
          placówki, opcji dla dzieci i kategorii przypadku (pilny lub stabilny).
          Wyszukiwania mogą ujawniać informacje o zdrowiu. Google Analytics
          używa plików cookie i przetwarza dane techniczne, w tym adres IP.
          Decyzję można zmienić lub wycofać w ustawieniach analityki w stopce.
          Wybór jest zapisywany w pamięci przeglądarki. Odmowa nie uniemożliwia
          korzystania z Serwisu.
        </p>

        <h2>7. Prawa Użytkownika</h2>
        <p>
          Użytkownikowi przysługuje prawo dostępu do danych, ich sprostowania,
          usunięcia, ograniczenia przetwarzania, wniesienia sprzeciwu oraz prawo
          wniesienia skargi do Prezesa UODO.
        </p>

        <h2>8. Kontakt</h2>
        <p>
          W sprawach związanych z ochroną danych osobowych można kontaktować się
          z Administratorem przez profil projektu lub dane kontaktowe wskazane w
          stopce Serwisu.
        </p>
      </article>
    </main>
  );
}
