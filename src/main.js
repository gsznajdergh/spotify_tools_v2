/**
 * Start aplikacji i prosty router na adresach z „#” (docs/plan.md, sekcja 3).
 *
 * Po karcie F01 ekran E0 naprawdę loguje: przycisk prowadzi na stronę Spotify
 * z listą uprawnień, powrót wymienia kod na token (PKCE), a „Wyloguj” czyści
 * pamięć karty i wraca na E0. Pozostałe ekrany mają na razie zastępczy tekst
 * i dochodzą w kartach F02, F03, F05 i F06.
 *
 * Tryb atrapy (zmienna VITE_TRYB_ATRAPY=tak) podstawia atrapę Spotify pod
 * `fetch` i nie wychodzi z przeglądarki: zamiast przejścia na stronę Spotify
 * aplikacja sama wraca na własny adres z fikcyjnym kodem, więc dalej idzie
 * dokładnie tą samą ścieżką co na produkcji. Konto fikcyjne wybiera się na E0.
 */

import { BladSesji, BladSpotify, zapytaj } from './spotify/zapytania.js';
import {
  czyZalogowany,
  kontoWSesji,
  odbierzPowrot,
  pobierzKonto,
  przywrocSesje,
  stanLogowania,
  ustawKonfiguracje,
  wyloguj,
  zalogujPrzezSpotify,
  przygotujLogowanie,
  adresPowrotu,
} from './spotify/logowanie.js';
import { widokE0 } from './widoki/e0.js';
import { widokE1 } from './widoki/e1.js';
import { dialogSesjaWygasla, KOMUNIKATY_LOGOWANIA, naglowekKonta, stopka } from './widoki/sesja.js';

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

/** Stan ekranu logowania: co pokazać nad przyciskiem po nieudanej próbie. */
const stanLogowaniaNaEkranie = { blad: null, ponownie: false };

let atrapaUchwyt = null;
let kontoAtrapy = 'uzytkownik-a';

/**
 * Wczytuje playlisty potrzebne szkieletowi E1.
 *
 * To minimalny odczyt na potrzeby F00-KA1. Karta F02 przenosi go do
 * `src/spotify/playlisty.js` i dokłada: parametr `fields`, stronicowanie,
 * `market`, wskaźnik postępu i licznik niedostępnych.
 */
export async function wczytajPlaylistyDoSzkieletu() {
  const konto = await pobierzKonto();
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

/**
 * Zamienia błąd na to, co widzi użytkownik.
 *
 * Wygaśnięcie sesji, którego nie dało się naprawić odnowieniem tokenu, kończy
 * się dialogiem „Sesja wygasła” nad bieżącym ekranem (F01-KA5, D1), a nie
 * wyrzuceniem na E0 — dzięki temu użytkownik nie traci tego, co robił.
 */
export function opiszBlad(powod) {
  if (powod instanceof BladSesji) return { sesjaWygasla: true, komunikat: null };
  if (powod instanceof BladSpotify) return { sesjaWygasla: false, komunikat: powod.message };
  return { sesjaWygasla: false, komunikat: 'Nie udało się wczytać playlist.' };
}

/** Wybiera widok na podstawie adresu z „#”. */
export async function narysuj(element, adres = '#logowanie') {
  const trasa = adres.split('/')[0] || '#logowanie';

  if (!czyZalogowany()) {
    element.innerHTML = widokE0({
      blad: stanLogowaniaNaEkranie.blad,
      ponownie: stanLogowaniaNaEkranie.ponownie,
      atrapa: trybAtrapy(),
      kontoAtrapy,
    });
    return;
  }

  if (trasa === '#playlisty') {
    try {
      const { konto, playlisty } = await wczytajPlaylistyDoSzkieletu();
      element.innerHTML = widokE1({ playlisty, konto });
    } catch (powod) {
      const opis = opiszBlad(powod);
      if (opis.sesjaWygasla) {
        pokazSesjaWygasla(element);
        return;
      }
      element.innerHTML = `
        ${naglowekKonta(kontoWSesji())}
        <h1 class="tytul-strony">Playlisty</h1>
        <div class="komunikat komunikat--blad" role="alert">
          <span class="komunikat__ikona" aria-hidden="true">!</span>
          <p class="komunikat__tresc">${opis.komunikat}</p>
          <button type="button" class="przycisk przycisk--drugorzedny przycisk--maly" data-akcja="odswiez">
            Spróbuj ponownie
          </button>
        </div>
        ${stopka()}`;
    }
    return;
  }

  if (trasa in EKRANY_W_BUDOWIE) {
    element.innerHTML = `
      ${naglowekKonta(kontoWSesji())}
      <h1 class="tytul-strony">W budowie</h1>
      <div class="komunikat komunikat--informacja" role="status">
        <span class="komunikat__ikona" aria-hidden="true">i</span>
        <p class="komunikat__tresc">${EKRANY_W_BUDOWIE[trasa]}</p>
      </div>
      ${stopka()}`;
    return;
  }

  // Zalogowany, ale adres nie wskazuje żadnego ekranu — idziemy na playlisty.
  element.innerHTML = widokE1({ playlisty: [], konto: kontoWSesji() });
}

/**
 * Ustawia adres ekranu bez przeładowania i bez zdarzenia `hashchange`.
 * Dzięki temu po logowaniu ekran rysuje się raz, a przycisk „wstecz” nie
 * wraca na adres z kodem ze Spotify (F01-KA3).
 */
function ustawTrase(trasa) {
  if (typeof window === 'undefined') return;
  if (window.location.hash === trasa) return;
  if (window.history?.replaceState) {
    window.history.replaceState({}, '', `${window.location.pathname}${window.location.search}${trasa}`);
    return;
  }
  window.location.hash = trasa;
}

/** Dokłada dialog „Sesja wygasła” nad bieżącym ekranem, nie zamiast niego. */
function pokazSesjaWygasla(element) {
  if (element.querySelector?.('[data-dialog="sesja-wygasla"]')) return;
  if (!element.innerHTML.trim()) {
    element.innerHTML = widokE0({ atrapa: trybAtrapy(), kontoAtrapy });
  }
  element.insertAdjacentHTML('beforeend', dialogSesjaWygasla());
  element.querySelector?.('[data-akcja="zaloguj-ponownie"]')?.focus();
}

// ---------------------------------------------------------------------------
// Tryb atrapy
// ---------------------------------------------------------------------------

/** Podstawia atrapę Spotify. Wywoływane tylko w trybie atrapy. */
async function wlaczTrybAtrapy() {
  // Import dynamiczny: w zwykłym wydaniu atrapa nie wchodzi do głównej paczki.
  const { wlaczAtrape } = await import('./atrapa/fetch.js');
  atrapaUchwyt = wlaczAtrape({ uzytkownik: kontoAtrapy });
  // Atrapa nie zna prawdziwego identyfikatora aplikacji ani sekretu —
  // to tylko wartość, żeby adres logowania dał się złożyć.
  ustawKonfiguracje({ idKlienta: 'atrapa-identyfikator', adresPowrotu: adresPowrotu() });
}

/**
 * Zamiast przejścia na stronę Spotify: atrapa wraca na własny adres z kodem.
 * Dalej działa ta sama ścieżka co na produkcji — odbiór kodu i wymiana na token.
 */
async function zalogujNaAtrapie(element) {
  if (atrapaUchwyt) atrapaUchwyt.uzytkownik = kontoAtrapy;
  const adres = await przygotujLogowanie();
  if (!adres) return;
  const powrot = new URL(adresPowrotu());
  powrot.searchParams.set('code', 'atrapa-kod');
  powrot.searchParams.set('state', stanLogowania() ?? '');
  await obsluzPowrot(element, powrot.toString());
}

// ---------------------------------------------------------------------------
// Przepływ logowania
// ---------------------------------------------------------------------------

async function obsluzPowrot(element, adresWejsciowy = undefined) {
  const { wynik } = await odbierzPowrot(adresWejsciowy);

  if (wynik === 'zalogowano') {
    stanLogowaniaNaEkranie.blad = null;
    stanLogowaniaNaEkranie.ponownie = false;
    ustawTrase('#playlisty');
    await narysuj(element, '#playlisty');
    return wynik;
  }

  if (wynik !== 'brak') {
    stanLogowaniaNaEkranie.blad = KOMUNIKATY_LOGOWANIA[wynik] ?? KOMUNIKATY_LOGOWANIA.blad;
    // Przycisk „Spróbuj ponownie” tylko przy braku połączenia (karta F01).
    stanLogowaniaNaEkranie.ponownie = wynik === 'brak-polaczenia';
    await narysuj(element, '#logowanie');
  }

  return wynik;
}

async function kliknieto(element, cel) {
  const akcja = cel?.dataset?.akcja;
  if (!akcja) return;

  if (akcja === 'zaloguj' || akcja === 'ponow' || akcja === 'zaloguj-ponownie') {
    stanLogowaniaNaEkranie.blad = null;
    stanLogowaniaNaEkranie.ponownie = false;
    if (akcja === 'zaloguj-ponownie') wyloguj();
    if (trybAtrapy()) await zalogujNaAtrapie(element);
    else await zalogujPrzezSpotify();
    return;
  }

  if (akcja === 'wyloguj') {
    wyloguj();
    stanLogowaniaNaEkranie.blad = null;
    stanLogowaniaNaEkranie.ponownie = false;
    ustawTrase('#logowanie');
    await narysuj(element, '#logowanie');
    return;
  }

  if (akcja === 'odswiez') {
    await narysuj(element, window.location.hash || '#playlisty');
  }
}

export async function start() {
  const element = document.querySelector('#aplikacja');
  if (!element) return;

  if (trybAtrapy()) await wlaczTrybAtrapy();

  przywrocSesje();

  element.addEventListener('click', (zdarzenie) => {
    const cel = zdarzenie.target.closest('[data-akcja]');
    if (cel) kliknieto(element, cel);
  });

  element.addEventListener('change', (zdarzenie) => {
    if (zdarzenie.target?.dataset?.pole === 'konto-atrapy') {
      kontoAtrapy = zdarzenie.target.value;
      if (atrapaUchwyt) atrapaUchwyt.uzytkownik = kontoAtrapy;
    }
  });

  const odswiez = () => { narysuj(element, window.location.hash); };
  window.addEventListener('hashchange', odswiez);

  // Powrót ze Spotify: kod jest w adresie strony. Gdy go nie ma, rysujemy ekran.
  const wynik = await obsluzPowrot(element);
  if (wynik === 'brak') {
    if (czyZalogowany() && !window.location.hash) ustawTrase('#playlisty');
    await narysuj(element, window.location.hash || '#logowanie');
  }
}

// W przeglądarce aplikacja startuje sama; w testach importujemy same funkcje.
if (typeof document !== 'undefined') {
  start();
}
