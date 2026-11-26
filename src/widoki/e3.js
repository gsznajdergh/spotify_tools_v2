/**
 * E3 — wszystkie niedostępne utwory z playlist do edycji, na jednej liście
 * (specyfikacja sekcja 5; karta F03 punkty 3–5).
 *
 * Co jest na ekranie: ścieżka „Playlisty › Utwory niedostępne” z klikalnym
 * pierwszym poziomem (W2), lista wierszy (tytuł, wykonawca, playlista, numer
 * pozycji) w kolejności playlist z E1 i numerów pozycji, i stopka z atrybucją
 * Spotify (F03-KA8).
 *
 * Powtórzenia (A7, DEC-20): ten sam niedostępny utwór stojący kilka razy na
 * JEDNEJ playliście to jeden wiersz z dopiskiem „2 wystąpienia (pozycje 15
 * i 25)”, bo jedno kliknięcie „Zamień” podmieni go na wszystkich tych
 * pozycjach. Ten sam utwór na różnych playlistach to osobne wiersze — to
 * osobne zamiany.
 *
 * Cały wiersz jest przyciskiem, więc Tab go znajduje, a Enter i spacja
 * otwierają E4 bez żadnego kodu od nas (karta F03 punkt 4, F03-KA6).
 *
 * Widok zwraca HTML jako tekst i nie dotyka DOM — testy nie potrzebują
 * przeglądarki.
 */

import { niedostepnePozycje } from '../spotify/dostepnosc.js';
import { naglowekKonta, stopka, toast } from './sesja.js';
import { sciezka } from './sciezka.js';

export const KOMUNIKAT_PUSTO = 'Nie masz niedostępnych utworów. Wszystkie utwory na Twoich playlistach działają.';

/**
 * Wiersze E3: niedostępne pozycje ze wszystkich playlist, z powtórzeniami
 * scalonymi w obrębie jednej playlisty.
 *
 * Kolejność: playlisty tak jak na E1, w playliście — rosnąco po numerze
 * pozycji. Wiersz scalony stoi na miejscu pierwszego wystąpienia.
 *
 * @returns {Array<{playlistaId, playlistaNazwa, tytul, wykonawca, numery: number[]}>}
 */
export function wierszeNiedostepnych(playlisty = []) {
  const wiersze = [];

  for (const playlista of playlisty) {
    // Klucz scalania: adres utworu (`spotify:track:…`), bo to po nim Spotify
    // rozpoznaje utwór przy zamianie (docs/plan.md 2.4). Gdy adresu nie ma,
    // schodzimy na identyfikator, a na końcu na tytuł z wykonawcą.
    const wedlugUtworu = new Map();

    for (const pozycja of niedostepnePozycje(playlista)) {
      const utwor = pozycja.utwor ?? {};
      const wykonawca = (utwor.wykonawcy ?? []).join(', ');
      const klucz = utwor.adres ?? utwor.id ?? `${utwor.tytul ?? ''}|${wykonawca}`;

      const juzJest = wedlugUtworu.get(klucz);
      if (juzJest) {
        juzJest.numery.push(pozycja.numer);
        continue;
      }

      const wiersz = {
        playlistaId: playlista.id,
        playlistaNazwa: playlista.nazwa,
        tytul: utwor.tytul ?? '',
        wykonawca,
        numery: [pozycja.numer],
      };
      wedlugUtworu.set(klucz, wiersz);
      wiersze.push(wiersz);
    }
  }

  for (const wiersz of wiersze) wiersz.numery.sort((a, b) => a - b);
  return wiersze;
}

/**
 * Dopisek o powtórzeniach — `null`, gdy utwór stoi na playliście raz.
 * „2 wystąpienia (pozycje 15 i 25)”, „5 wystąpień (pozycje 1, 2, 3, 4 i 5)”.
 */
export function opisWystapien(numery = []) {
  if (numery.length < 2) return null;
  return `${numery.length} ${odmianaWystapien(numery.length)} (pozycje ${wyliczenie(numery)})`;
}

/** 2–4 wystąpienia, 5 i więcej wystąpień (bez „1”, bo wtedy nie ma dopisku). */
export function odmianaWystapien(ile) {
  const reszta100 = ile % 100;
  const reszta10 = ile % 10;
  if (reszta10 >= 2 && reszta10 <= 4 && !(reszta100 >= 12 && reszta100 <= 14)) return 'wystąpienia';
  return 'wystąpień';
}

/** „15 i 25”, „1, 2 i 3” — przecinki, a przed ostatnim „i”. */
function wyliczenie(liczby) {
  if (liczby.length === 1) return String(liczby[0]);
  return `${liczby.slice(0, -1).join(', ')} i ${liczby[liczby.length - 1]}`;
}

/**
 * @param {object} opcje
 * @param {Array} opcje.playlisty — playlisty do edycji razem z `pozycje`
 * @param {object|null} opcje.konto — dane konta do paska z „Wyloguj”
 * @param {string|null} opcje.sukces — komunikat po udanej zamianie (karta F06)
 */
export function widokE3({ playlisty = [], konto = null, sukces = null } = {}) {
  const wiersze = wierszeNiedostepnych(playlisty);

  const tresc = wiersze.length === 0
    ? `
      <div class="stan-pusty">
        <p class="stan-pusty__tresc">${KOMUNIKAT_PUSTO}</p>
        <a class="przycisk przycisk--drugorzedny" href="#playlisty">Wróć do playlist</a>
      </div>`
    : lista(wiersze);

  return `
    ${naglowekKonta(konto)}
    ${sciezka([
      { nazwa: 'Playlisty', adres: '#playlisty' },
      { nazwa: 'Utwory niedostępne' },
    ])}
    <h1 class="tytul-strony">Utwory niedostępne</h1>
    ${tresc}
    ${stopka({ logo: true })}
    ${toast(sukces)}
  `;
}

function lista(wiersze) {
  return `
    <div class="lista-niedostepnych">
      <div class="wiersz-nd wiersz-nd--naglowek" aria-hidden="true">
        <span class="wiersz-nd__tytul">Tytuł</span>
        <span class="wiersz-nd__playlista">Playlista</span>
        <span class="wiersz-nd__pozycja">Pozycja</span>
      </div>
      <ul class="lista-niedostepnych__pozycje">
        ${wiersze.map(wiersz).join('\n')}
      </ul>
    </div>`;
}

function wiersz(dane) {
  const tytul = tekst(dane.tytul);
  const wykonawca = tekst(dane.wykonawca);
  const playlista = tekst(dane.playlistaNazwa);
  const dopisek = opisWystapien(dane.numery);
  // Zamiana obejmuje wszystkie wystąpienia naraz, więc E4 otwieramy dla
  // pierwszej pozycji — reszta jedzie z nią (DEC-20).
  const numer = dane.numery[0];

  const nazwaDlaCzytnika = dopisek
    ? `Zamień: ${tytul} — ${wykonawca}, playlista ${playlista}, ${tekst(dopisek)}`
    : `Zamień: ${tytul} — ${wykonawca}, playlista ${playlista}, pozycja ${numer}`;

  return `
        <li>
          <button type="button" class="wiersz-nd wiersz-nd--klikalny"
                  data-akcja="zamien" data-playlista="${tekst(dane.playlistaId)}"
                  data-numer="${numer}" data-skad="e3"
                  aria-label="${nazwaDlaCzytnika}">
            <span class="wiersz-nd__tytul">
              <span class="wiersz-nd__nazwa">${tytul}</span>
              <span class="wiersz-nd__wykonawca">${wykonawca}</span>
            </span>
            <span class="wiersz-nd__playlista">${playlista}</span>
            <span class="wiersz-nd__pozycja">
              <span class="wiersz-nd__numer">${numer}</span>
              ${dopisek ? `<span class="wiersz-nd__wystapienia">${tekst(dopisek)}</span>` : ''}
            </span>
          </button>
        </li>`;
}

function tekst(wartosc) {
  return String(wartosc)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
