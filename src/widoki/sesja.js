/**
 * Elementy wspólne dla wszystkich ekranów, które dochodzą z kartą F01:
 * dopisek z A16, nagłówek z nazwą konta i przyciskiem „Wyloguj” oraz dialog
 * „Sesja wygasła” (design.md, sekcja 13).
 *
 * Teksty komunikatów są przepisane z karty F01 co do znaku — tak wymaga
 * design.md, sekcja 13 („Teksty komunikatów są w kartach funkcji”).
 */

/** Dopisek wymagany przez A16 — na E0 i w stopce każdego ekranu. */
export const DOPISEK_A16 = 'Nieoficjalne narzędzie, niezwiązane ze Spotify';

/** Komunikaty nieudanego logowania (karta F01: F01-KA2 i przypadki brzegowe). */
export const KOMUNIKATY_LOGOWANIA = {
  odmowa: 'Bez dostępu do playlist aplikacja nie może działać.',
  blad: 'Nie udało się zalogować. Spróbuj ponownie.',
  'brak-polaczenia': 'Brak połączenia ze Spotify. Sprawdź internet i spróbuj ponownie.',
};

export function stopka() {
  return `<p class="stopka">${DOPISEK_A16}</p>`;
}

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
