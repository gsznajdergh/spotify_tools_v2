/**
 * E4 — wybór zamiennika. Ekran powstaje w kartach F05 (lista wersji) i F06
 * (zapis); karta F03 buduje z niego tylko tyle, ile jest jej potrzebne:
 * wejście z E2 i z E3 oraz ścieżka nawigacji, która pokazuje, SKĄD użytkownik
 * przyszedł (karta F03 punkt 4, F03-KA3 i F03-KA6).
 *
 * Ścieżka ma dwa warianty, bo dwa są wejścia:
 *   z E2: „Playlisty › [nazwa playlisty] › Wybierz zamiennik”
 *   z E3: „Playlisty › Utwory niedostępne › Wybierz zamiennik”
 *
 * Stopka jest bez logo Spotify: atrybucja dochodzi tu razem z listą wersji
 * w karcie F05 (F05-KA6, docs/plan.md sekcja 10 P4). Na razie ten ekran nie
 * pokazuje żadnych metadanych ze Spotify.
 */

import { naglowekKonta, stopka } from './sesja.js';
import { sciezka } from './sciezka.js';

export const TYTUL_E4 = 'Wybierz zamiennik';

export const KOMUNIKAT_W_BUDOWIE = 'Wybór zamiennika (E4) powstaje w kartach F05 i F06.';

/**
 * @param {object} opcje
 * @param {object|null} opcje.playlista — playlista, z której przyszła pozycja
 * @param {number|null} opcje.numer — numer pozycji na playliście
 * @param {'e2'|'e3'} opcje.skad — ekran, z którego przyszedł użytkownik
 * @param {object|null} opcje.konto
 */
export function widokE4({ playlista = null, numer = null, skad = 'e2', konto = null } = {}) {
  const poziomSrodkowy = skad === 'e3'
    ? { nazwa: 'Utwory niedostępne', adres: '#niedostepne' }
    : { nazwa: playlista?.nazwa ?? 'Playlista', adres: playlista ? `#playlista/${playlista.id}` : null };

  return `
    ${naglowekKonta(konto)}
    ${sciezka([
      { nazwa: 'Playlisty', adres: '#playlisty' },
      poziomSrodkowy,
      { nazwa: TYTUL_E4 },
    ])}
    <h1 class="tytul-strony">${TYTUL_E4}</h1>
    <div class="komunikat komunikat--informacja" role="status">
      <span class="komunikat__ikona" aria-hidden="true">i</span>
      <p class="komunikat__tresc">${KOMUNIKAT_W_BUDOWIE}</p>
    </div>
    ${pozycjaOpis(playlista, numer)}
    ${stopka()}
  `;
}

/** Która pozycja jest wybrana — żeby przy sprawdzaniu ręcznym było to widać. */
function pozycjaOpis(playlista, numer) {
  if (!playlista || numer === null) return '';
  return `<p class="tekst-pomocniczy">Pozycja ${numer} na playliście ${tekst(playlista.nazwa)}.</p>`;
}

function tekst(wartosc) {
  return String(wartosc)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
