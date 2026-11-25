/**
 * E0 — ekran logowania (design.md, sekcja 13).
 *
 * W karcie F00 to szkielet: ekran jest, przycisk jest, ale samo logowanie
 * przez Spotify (PKCE, token, wylogowanie) buduje karta F01.
 *
 * Widok zwraca HTML jako tekst, bez dotykania DOM — dzięki temu testy nie
 * potrzebują przeglądarki.
 */

export function widokE0({ blad = null } = {}) {
  const komunikat = blad
    ? `<div class="komunikat komunikat--blad" role="alert">
         <span class="komunikat__ikona" aria-hidden="true">!</span>
         <p class="komunikat__tresc">${tekst(blad)}</p>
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
      <p class="tekst-pomocniczy">
        Aplikacja nie ma własnych kont i nic nie przechowuje. Dane Twoich playlist
        zostają w Spotify.
      </p>
      <p class="stopka">Nieoficjalne narzędzie, niezwiązane ze Spotify</p>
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
