/**
 * E0 — ekran logowania (design.md, sekcja 13).
 *
 * F00 zrobił tu szkielet. Karta F01 podłącza przycisk do logowania przez
 * Spotify i dokłada komunikaty nieudanego logowania jako „komunikat w treści”
 * nad przyciskiem — z opcjonalnym przyciskiem „Spróbuj ponownie” przy braku
 * połączenia (design.md, sekcja 13; karta F01, przypadki brzegowe).
 * Karta F08 dokłada informację o danych (F08-KA4) i komunikat dla konta
 * spoza listy dostępu (F08-KA3; tekst w `sesja.js`).
 *
 * Widok zwraca HTML jako tekst, bez dotykania DOM — dzięki temu testy nie
 * potrzebują przeglądarki.
 */

import { stopka } from './sesja.js';

/**
 * Informacja o danych na E0 (karta F08 punkt 3, F08-KA4) — przepisana z karty
 * co do znaku. Zastępuje wcześniejsze zdanie z karty F00 („Aplikacja nie ma
 * własnych kont i nic nie przechowuje…”) — design.md przewiduje na E0 jedną
 * informację o danych, a karta F08 podaje jej brzmienie.
 */
export const INFORMACJA_O_DANYCH = 'Aplikacja odczytuje Twoje playlisty w Spotify i niczego nie przechowuje. '
  + 'Zmienia playlistę tylko wtedy, gdy klikniesz „Zapisz”.';

/** Konta atrapy do wyboru w trybie atrapy (karta F01, „Jak sprawdzić ręcznie”). */
const KONTA_ATRAPY = [
  { id: 'uzytkownik-a', nazwa: 'Użytkownik A' },
  { id: 'uzytkownik-b', nazwa: 'Użytkownik B' },
];

/**
 * @param {object} opcje
 * @param {string|null} opcje.blad — komunikat nieudanego logowania
 * @param {boolean} opcje.ponownie — czy pokazać przycisk „Spróbuj ponownie”
 * @param {boolean} opcje.atrapa — tryb atrapy: wybór konta fikcyjnego
 * @param {string} opcje.kontoAtrapy — które konto atrapy jest wybrane
 */
export function widokE0({
  blad = null,
  ponownie = false,
  atrapa = false,
  kontoAtrapy = 'uzytkownik-a',
} = {}) {
  const przyciskPonow = ponownie
    ? `<button type="button" class="przycisk przycisk--drugorzedny przycisk--maly" data-akcja="ponow">
           Spróbuj ponownie
         </button>`
    : '';

  const komunikat = blad
    ? `<div class="komunikat komunikat--blad" role="alert">
         <span class="komunikat__ikona" aria-hidden="true">!</span>
         <p class="komunikat__tresc">${tekst(blad)}</p>
         ${przyciskPonow}
       </div>`
    : '';

  // Widoczny tylko w trybie atrapy: pozwala sprawdzić N6 (zaloguj A, wyloguj,
  // zaloguj B) bez dotykania prawdziwego konta. Poza atrapą tego nie ma.
  const wyborKonta = atrapa
    ? `<div class="wybor-atrapy">
         <label class="tekst-pomocniczy" for="konto-atrapy">Tryb atrapy — konto fikcyjne:</label>
         <select id="konto-atrapy" data-pole="konto-atrapy">
           ${KONTA_ATRAPY.map((k) => `<option value="${k.id}"${k.id === kontoAtrapy ? ' selected' : ''}>${k.nazwa}</option>`).join('')}
         </select>
       </div>`
    : '';

  return `
    <div class="ekran-logowania">
      <div class="ekran-logowania__logo" aria-hidden="true">ST</div>
      <h1 class="tytul-strony">Spotify tools</h1>
      <p class="tekst-pomocniczy">
        Zbiera niedostępne utwory ze wszystkich Twoich playlist i podpowiada dostępne wersje.
      </p>
      ${komunikat}
      <button type="button" class="przycisk przycisk--glowny" data-akcja="zaloguj">
        Zaloguj przez Spotify
      </button>
      ${wyborKonta}
      <p class="tekst-pomocniczy" data-element="informacja-o-danych">
        ${INFORMACJA_O_DANYCH}
      </p>
      ${stopka()}
    </div>
  `;
}

function tekst(wartosc) {
  return String(wartosc)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
