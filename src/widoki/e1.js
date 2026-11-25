/**
 * E1 — lista playlist (specyfikacja, sekcja 5).
 *
 * W karcie F00 to szkielet: kafelki playlist i dopisek dla cudzej playlisty
 * obserwowanej (A2). Karta F01 dokłada nagłówek z nazwą wyświetlaną konta
 * i przyciskiem „Wyloguj” (karta F01, punkt 3). Przycisk „Utwory niedostępne”
 * z licznikiem, wskaźnik postępu wczytywania i przycisk „Odśwież” dochodzą
 * w karcie F02; kafelek „Polubione utwory” na początku listy dochodzi w F09
 * (wtedy kafelków jest 7).
 */

import { naglowekKonta, stopka } from './sesja.js';

export function widokE1({ playlisty = [], konto = null } = {}) {
  const kafelki = playlisty.map(kafelek).join('\n');

  return `
    ${naglowekKonta(konto)}
    <h1 class="tytul-strony">Playlisty</h1>
    <ul class="siatka-playlist">
      ${kafelki}
    </ul>
    ${stopka()}
  `;
}

function kafelek(playlista) {
  const cudza = playlista.liczbaUtworow === null;
  const opis = cudza
    // Cudzej playlisty nie da się odczytać w trybie deweloperskim (A2).
    ? 'Playlista innej osoby — nie można jej sprawdzić'
    : liczbaUtworow(playlista.liczbaUtworow);

  return `
      <li class="karta ${cudza ? 'karta--cudza' : ''}" data-playlista="${tekst(playlista.id)}">
        <div class="karta__okladka" aria-hidden="true">♪</div>
        <p class="karta__nazwa" title="${tekst(playlista.nazwa)}">${tekst(playlista.nazwa)}</p>
        <p class="karta__opis">${tekst(opis)}</p>
      </li>`;
}

/** Odmiana po polsku: 1 utwór, 2–4 utwory, 5 i więcej utworów. */
export function liczbaUtworow(ile) {
  const reszta100 = ile % 100;
  const reszta10 = ile % 10;
  if (ile === 1) return '1 utwór';
  if (reszta10 >= 2 && reszta10 <= 4 && !(reszta100 >= 12 && reszta100 <= 14)) return `${ile} utwory`;
  return `${ile} utworów`;
}

function tekst(wartosc) {
  return String(wartosc)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
