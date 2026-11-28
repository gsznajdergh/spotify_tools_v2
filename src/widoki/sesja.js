/**
 * Elementy wspólne dla wszystkich ekranów, które dochodzą z kartą F01:
 * dopisek z A16, nagłówek z nazwą konta i przyciskiem „Wyloguj” oraz dialog
 * „Sesja wygasła” (design.md, sekcja 13).
 *
 * Karta F03 dokłada do stopki atrybucję Spotify: pełne logo (znak plus napis)
 * na ekranach, które pokazują metadane ze Spotify — E2 i E3 (F03-KA8,
 * docs/plan.md 2.12 i sekcja 10 P4). Od karty F05 korzysta z niej także E4.
 *
 * Teksty komunikatów są przepisane z karty F01 co do znaku — tak wymaga
 * design.md, sekcja 13 („Teksty komunikatów są w kartach funkcji”).
 */

/** Dopisek wymagany przez A16 — na E0 i w stopce każdego ekranu. */
export const DOPISEK_A16 = 'Nieoficjalne narzędzie, niezwiązane ze Spotify';

/**
 * Atrybucja Spotify (F03-KA8).
 *
 * Plik `public/spotify-logo-zielone.svg` powstał z oficjalnego
 * `logo/full-logo-framed.svg` z materiałów Spotify dla deweloperów: zdjęta
 * została szara ramka (to ilustracja pola ochronnego z wytycznych, nie część
 * logo), kadr przycięty do samego znaku, a kolor zmieniony z czerni na
 * oficjalną zieleń `#1ED760` — czyli na wariant, który Spotify dopuszcza.
 * Kształtów nie ruszaliśmy.
 *
 * Zieleni wolno użyć wyłącznie na czarnym albo białym tle, dlatego stopka
 * z logo ma własne czarne tło (`--color-bg-outer`), a nie tło strony
 * `#121212` — decyzja właściciela z 25.11.2026.
 *
 * Szerokość 140 px jest wpisana w znacznik, bo wytyczne wymagają co najmniej
 * 70 px, a kryterium F03-KA8 sprawdza właśnie zadeklarowaną szerokość.
 */
export const LOGO_SPOTIFY = {
  adres: '/spotify-logo-zielone.svg',
  szerokosc: 140,
  wysokosc: 39,
};

/**
 * Stopka ekranu.
 *
 * @param {object} opcje
 * @param {boolean} opcje.logo — czy dołożyć atrybucję Spotify. Włączone na
 *   ekranach z metadanymi ze Spotify (E2, E3); na E0 i E1 zostaje sam dopisek
 *   z A16, bo karta F03 obejmuje tylko te dwa ekrany.
 */
export function stopka({ logo = false } = {}) {
  // Samo logo, bez linku: link „Otwórz w Spotify” należy do karty F05 (F05-KA6).
  const atrybucja = logo
    ? `
      <img class="stopka__logo" src="${LOGO_SPOTIFY.adres}" alt="Spotify"
           width="${LOGO_SPOTIFY.szerokosc}" height="${LOGO_SPOTIFY.wysokosc}" />`
    : '';

  return `
    <footer class="stopka${logo ? ' stopka--z-logo' : ''}">
      ${atrybucja}
      <p class="stopka__dopisek">${DOPISEK_A16}</p>
    </footer>`;
}

/**
 * Komunikat po udanej zamianie (karta F06 punkt 4; specyfikacja sekcja 5).
 * Pokazywany dopiero po potwierdzeniu przez Spotify (A4).
 */
export const KOMUNIKAT_ZAPISANO = 'Zapisano. Utwór został zastąpiony.';

/**
 * Wybrana wersja była już w Polubionych — aplikacja usunęła tylko niedostępną
 * (A19, F09-KA5). Tekst przepisany z A19 co do znaku.
 *
 * Stoi tu, a nie w `e4.js`, bo pokazuje go ekran, na który wracamy po zapisie —
 * tak samo jak komunikat o udanej zamianie.
 */
export const KOMUNIKAT_WERSJA_JUZ_POLUBIONA = 'Ta wersja była już w Polubionych — usunięto tylko niedostępną.';

/**
 * Toast — jedyny komunikat, który w tej aplikacji nie stoi w treści ekranu
 * (design.md, sekcja 6: „tylko komunikaty o sukcesie, biały z czarnym tekstem,
 * role=status”). Błędy są komunikatami w treści, nie toastami (sekcja 13).
 *
 * Znikanie po ~3 sekundach robi animacja CSS, nie `setTimeout`: toast pojawia
 * się raz, po odrysowaniu ekranu po udanym zapisie, więc nie ma czego gasić
 * ani sprzątać po timerze.
 */
export function toast(tresc) {
  if (!tresc) return '';
  return `
    <div class="toast" role="status">${tekst(tresc)}</div>`;
}

/** Komunikaty nieudanego logowania (karta F01: F01-KA2 i przypadki brzegowe; karta F08: F08-KA3). */
export const KOMUNIKATY_LOGOWANIA = {
  odmowa: 'Bez dostępu do playlist aplikacja nie może działać.',
  blad: 'Nie udało się zalogować. Spróbuj ponownie.',
  'brak-polaczenia': 'Brak połączenia ze Spotify. Sprawdź internet i spróbuj ponownie.',
  // Konto spoza listy dostępu w panelu Spotify (karta F08, F08-KA3).
  'brak-dostepu': 'Twoje konto nie ma jeszcze dostępu do aplikacji. Poproś właściciela o dodanie.',
};

/**
 * Nagłówek z nazwą wyświetlaną konta i przyciskiem „Wyloguj”
 * (karta F01, punkt 3). Bez konta nie rysuje niczego — tak wygląda E1
 * w trybie szkieletu z F00 i w testach, które konta nie podają.
 */
export function naglowekKonta(konto = null) {
  if (!konto) return '';
  return `
    <div class="pasek-konta">
      <p class="pasek-konta__nazwa">${tekst(konto.nazwa)}</p>
      <button type="button" class="przycisk przycisk--drugorzedny przycisk--maly" data-akcja="wyloguj">
        Wyloguj
      </button>
    </div>`;
}

/**
 * Dialog „Sesja wygasła” — zachowanie awaryjne, gdy odnowienie tokenu się nie
 * udało (F01-KA5, docs/plan.md D1). Nie zamyka się kliknięciem w tło ani
 * klawiszem Esc, bo bez ponownego logowania nie da się pracować dalej
 * (design.md, sekcja 13).
 */
export function dialogSesjaWygasla() {
  return `
    <div class="tlo-dialogu" data-dialog="sesja-wygasla">
      <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="tytul-sesja-wygasla">
        <h2 class="dialog__tytul" id="tytul-sesja-wygasla">Sesja wygasła</h2>
        <p class="dialog__tresc">Sesja wygasła. Zaloguj się ponownie.</p>
        <div class="dialog__akcje">
          <button type="button" class="przycisk przycisk--glowny" data-akcja="zaloguj-ponownie" autofocus>
            Zaloguj się ponownie
          </button>
        </div>
      </div>
    </div>`;
}

function tekst(wartosc) {
  return String(wartosc)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
