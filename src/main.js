/**
 * Start aplikacji i prosty router na adresach z „#” (docs/plan.md, sekcja 3).
 *
 * Karta F00 buduje szkielet: E0 (bez samego logowania — to F01) oraz E1
 * z kafelkami playlist. Pozostałe ekrany mają na razie zastępczy tekst
 * i dochodzą w kartach F03, F05 i F06.
 *
 * Tryb atrapy (zmienna VITE_TRYB_ATRAPY=tak) podstawia atrapę Spotify pod
 * `fetch` i pomija logowanie, żeby właściciel mógł zobaczyć E1 na fikcyjnych
 * danych bez dotykania prawdziwego konta (karta F00, F00-KA1).
 */

import { ustawToken, zapytaj, BladSpotify } from './spotify/zapytania.js';
import { widokE0 } from './widoki/e0.js';
import { widokE1 } from './widoki/e1.js';

/** Czy aplikacja działa na atrapie. */
export function trybAtrapy() {
  const zmienne = typeof import.meta !== 'undefined' ? (import.meta.env ?? {}) : {};
  return String(zmienne.VITE_TRYB_ATRAPY ?? '').toLowerCase() === 'tak';
}

/** Ekrany, które powstaną w kolejnych kartach. */
const EKRANY_W_BUDOWIE = {
  '#playlista': 'Ekran playlisty (E2) powstaje w karcie F03.',
  '#niedostepne': 'Lista utworów niedostępnych (E3) powstaje w karcie F03.',
  '#zamiennik': 'Wybór zamiennika (E4) powstaje w kartach F05 i F06.',
};

/**
 * Wczytuje playlisty potrzebne szkieletowi E1.
 *
 * To minimalny odczyt na potrzeby F00-KA1. Karta F02 przenosi go do
 * `src/spotify/playlisty.js` i dokłada: parametr `fields`, stronicowanie,
 * `market`, wskaźnik postępu i licznik niedostępnych.
 */
export async function wczytajPlaylistyDoSzkieletu() {
  const konto = await zapytaj('/me');
  const strona = await zapytaj('/me/playlists', { parametry: { limit: 50 } });

  const playlisty = strona.items.map((p) => ({
    id: p.id,
    nazwa: p.name,
    // Cudza playlista obserwowana nie zwraca liczby utworów (A2) — stąd null.
    liczbaUtworow: p.tracks?.total ?? null,
    // Jedyne źródło prawdy dla N5 (docs/plan.md, D10).
    mozliwaEdycja: p.owner?.id === konto.id || p.collaborative === true,
  }));

  return { konto, playlisty };
}

/** Wybiera widok na podstawie adresu z „#”. */
export async function narysuj(element, adres = '#logowanie') {
  const trasa = adres.split('/')[0] || '#logowanie';

  if (trasa === '#playlisty') {
    try {
      const { playlisty } = await wczytajPlaylistyDoSzkieletu();
      element.innerHTML = widokE1({ playlisty });
    } catch (powod) {
      const komunikat = powod instanceof BladSpotify
        ? powod.message
        : 'Nie udało się wczytać playlist.';
      element.innerHTML = widokE0({ blad: komunikat });
    }
    return;
  }

  if (trasa in EKRANY_W_BUDOWIE) {
    element.innerHTML = `
      <h1 class="tytul-strony">W budowie</h1>
      <div class="komunikat komunikat--informacja" role="status">
        <span class="komunikat__ikona" aria-hidden="true">i</span>
        <p class="komunikat__tresc">${EKRANY_W_BUDOWIE[trasa]}</p>
      </div>`;
    return;
  }

  element.innerHTML = widokE0();
}

/** Podstawia atrapę Spotify. Wywoływane tylko w trybie atrapy. */
async function wlaczTrybAtrapy() {
  // Import dynamiczny: w zwykłym wydaniu atrapa nie wchodzi do głównej paczki.
  const { wlaczAtrape } = await import('./atrapa/fetch.js');
  wlaczAtrape({ uzytkownik: 'uzytkownik-a' });
  // Atrapa nie sprawdza wartości tokenu — pilnuje tylko, że jakiś przyszedł (N3).
  ustawToken('atrapa-token-dostepu');
}

export async function start() {
  const element = document.querySelector('#aplikacja');
  if (!element) return;

  if (trybAtrapy()) {
    await wlaczTrybAtrapy();
    if (!window.location.hash) window.location.hash = '#playlisty';
  }

  const odswiez = () => { narysuj(element, window.location.hash); };
  window.addEventListener('hashchange', odswiez);
  await narysuj(element, window.location.hash || '#logowanie');
}

// W przeglądarce aplikacja startuje sama; w testach importujemy same funkcje.
if (typeof document !== 'undefined') {
  start();
}
