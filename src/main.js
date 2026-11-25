/**
 * Start aplikacji i prosty router na adresach z „#” (docs/plan.md, sekcja 3).
 *
 * Po karcie F01 ekran E0 naprawdę loguje: przycisk prowadzi na stronę Spotify
 * z listą uprawnień, powrót wymienia kod na token (PKCE), a „Wyloguj” czyści
 * pamięć karty i wraca na E0. Po karcie F02 E1 wczytuje wszystkie playlisty
 * i utwory playlist do edycji, pokazuje postęp w trakcie i licznik
 * niedostępnych na przycisku. Pozostałe ekrany mają na razie zastępczy tekst
 * i dochodzą w kartach F03, F05 i F06.
 *
 * Tryb atrapy (zmienna VITE_TRYB_ATRAPY=tak) podstawia atrapę Spotify pod
 * `fetch` i nie wychodzi z przeglądarki: zamiast przejścia na stronę Spotify
 * aplikacja sama wraca na własny adres z fikcyjnym kodem, więc dalej idzie
 * dokładnie tą samą ścieżką co na produkcji. Konto fikcyjne wybiera się na E0.
 */

import { BladSesji, BladSpotify } from './spotify/zapytania.js';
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
import { czyTrwaWczytywanie, wczytajPlaylisty, wczytajWszystko } from './spotify/playlisty.js';
import { widokE0 } from './widoki/e0.js';
import { widokE1 } from './widoki/e1.js';
import { widokE2 } from './widoki/e2.js';
import { widokE3 } from './widoki/e3.js';
import { widokE4 } from './widoki/e4.js';
import { dialogSesjaWygasla, KOMUNIKATY_LOGOWANIA } from './widoki/sesja.js';

/** Czy aplikacja działa na atrapie. */
export function trybAtrapy() {
  const zmienne = typeof import.meta !== 'undefined' ? (import.meta.env ?? {}) : {};
  return String(zmienne.VITE_TRYB_ATRAPY ?? '').toLowerCase() === 'tak';
}

/** Stan ekranu logowania: co pokazać nad przyciskiem po nieudanej próbie. */
const stanLogowaniaNaEkranie = { blad: null, ponownie: false };

let atrapaUchwyt = null;
let kontoAtrapy = 'uzytkownik-a';

/**
 * Sam odczyt listy playlist, bez utworów — tyle, ile potrzebował szkielet
 * z karty F00 (F00-KA1).
 *
 * Karta F02 przeniosła odczyt do `src/spotify/playlisty.js` (stronicowanie,
 * `market`, `fields`, postęp, licznik), ale ta funkcja zostaje jako cienka
 * nakładka: sprawdzają ją testy F00 i N3, a AGENTS.md zabrania zmieniać
 * oczekiwany wynik istniejącego testu. Dlatego oddaje PEŁNĄ listę playlist,
 * z cudzymi obserwowanymi — żywy ekran E1 pokazuje od 25.11.2026 tylko
 * playlisty do edycji (docs/plan.md 2.16) i chodzi inną drogą:
 * `wczytajWszystko()`.
 */
export async function wczytajPlaylistyDoSzkieletu() {
  const konto = await pobierzKonto();
  const playlisty = await wczytajPlaylisty({ konto, tylkoDoEdycji: false });
  return { konto, playlisty };
}

/** Stan ekranu E1 między odrysowaniami (karta F02). */
const stanE1 = {
  playlisty: [],
  licznik: 0,
  wczytywanie: null,
  blad: null,
};

/** Czyści ekran E1 — wywoływane przy wylogowaniu (A10, N6). */
export function zapomnijStanE1() {
  stanE1.playlisty = [];
  stanE1.licznik = 0;
  stanE1.wczytywanie = null;
  stanE1.blad = null;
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
    await pokazPlaylisty(element);
    return;
  }

  // E2, E3 i E4 czytają to, co wczytało E1. Po wejściu prosto z adresu
  // (zakładka, odświeżenie strony) stanu jeszcze nie ma — wtedy wczytujemy
  // wszystko tak samo jak na E1, z postępem na ekranie (karta F03).
  if (trasa === '#playlista' || trasa === '#niedostepne' || trasa === '#zamiennik') {
    await upewnijSieZeWczytane(element);
    const czesci = adres.split('/');

    if (trasa === '#playlista') {
      element.innerHTML = widokE2({
        playlista: znajdzPlayliste(czesci[1]),
        konto: kontoWSesji(),
      });
      return;
    }

    if (trasa === '#niedostepne') {
      element.innerHTML = widokE3({ playlisty: stanE1.playlisty, konto: kontoWSesji() });
      return;
    }

    const numer = Number(czesci[2]);
    element.innerHTML = widokE4({
      playlista: znajdzPlayliste(czesci[1]),
      numer: Number.isFinite(numer) ? numer : null,
      skad: czesci[3] === 'e3' ? 'e3' : 'e2',
      konto: kontoWSesji(),
    });
    return;
  }

  // Zalogowany, ale adres nie wskazuje żadnego ekranu — idziemy na playlisty.
  await pokazPlaylisty(element);
}

/** Playlista ze stanu E1 po identyfikatorze z adresu; `null`, gdy jej nie ma. */
export function znajdzPlayliste(id) {
  if (!id) return null;
  return stanE1.playlisty.find((p) => p.id === id) ?? null;
}

/**
 * Dla ekranów, które tylko czytają dane z E1: wczytuje je, jeśli ich nie ma.
 * Gdy wczytywanie już trwa, nie startuje drugiego (tak samo jak „Odśwież”).
 */
async function upewnijSieZeWczytane(element) {
  if (stanE1.playlisty.length > 0) return;
  if (czyTrwaWczytywanie()) return;
  await pokazPlaylisty(element);
}

/**
 * Przejście na inny ekran z wpisem w historii przeglądarki — dzięki temu
 * „wstecz” wraca na poprzedni ekran (W2). Ekran rysuje `hashchange`.
 * `ustawTrase` z `replaceState` zostaje tam, gdzie wpisu w historii być nie
 * powinno: po logowaniu (F01-KA3).
 */
async function idzDo(element, trasa) {
  if (typeof window === 'undefined' || window.location.hash === trasa) {
    await narysuj(element, trasa);
    return;
  }
  window.location.hash = trasa;
}

/** Rysuje E1 ze stanu, który trzyma `stanE1`. */
function rysujE1(element) {
  element.innerHTML = widokE1({
    playlisty: stanE1.playlisty,
    konto: kontoWSesji(),
    licznik: stanE1.licznik,
    wczytywanie: stanE1.wczytywanie,
    blad: stanE1.blad,
  });
}

/**
 * E1: wczytuje wszystko i rysuje ekran w trakcie — najpierw postęp i skeletony,
 * potem kafelki i licznik (karta F02, punkty 1–2).
 *
 * Kliknięcie „Odśwież” w trakcie wczytywania nic nie robi: wczytywanie już
 * trwa, a drugie nie startuje (karta F02, przypadki brzegowe). Pilnują tego
 * dwa zabezpieczenia — to sprawdzenie i `wczytajWszystko`, które oddaje
 * wczytywanie już rozpoczęte.
 */
export async function pokazPlaylisty(element, { odczekaj } = {}) {
  if (czyTrwaWczytywanie()) return;

  stanE1.blad = null;
  stanE1.wczytywanie = { sprawdzone: 0, wszystkie: stanE1.playlisty.length };
  rysujE1(element);

  try {
    const wynik = await wczytajWszystko({
      naPostep: ({ sprawdzone, wszystkie, licznik, playlisty }) => {
        stanE1.wczytywanie = { sprawdzone, wszystkie };
        stanE1.licznik = licznik;
        stanE1.playlisty = playlisty;
        rysujE1(element);
      },
      ...(odczekaj ? { odczekaj } : {}),
    });

    stanE1.playlisty = wynik.playlisty;
    stanE1.licznik = wynik.licznik;
    stanE1.blad = wynik.blad;
  } catch (powod) {
    const opis = opiszBlad(powod);
    if (opis.sesjaWygasla) {
      stanE1.wczytywanie = null;
      pokazSesjaWygasla(element);
      return;
    }
    stanE1.blad = { komunikat: opis.komunikat, ponowienie: true };
  }

  stanE1.wczytywanie = null;
  rysujE1(element);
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
    // Po wylogowaniu nie zostaje nic z poprzedniego konta — także playlisty
    // i licznik na ekranie (N6, A10).
    zapomnijStanE1();
    ustawTrase('#logowanie');
    await narysuj(element, '#logowanie');
    return;
  }

  if (akcja === 'niedostepne') {
    await idzDo(element, '#niedostepne');
    return;
  }

  // „Zamień” na E2 oraz kliknięcie albo Enter na wierszu E3 (karta F03 punkt 4).
  // `data-skad` niesie informację, z którego ekranu przyszedł użytkownik —
  // E4 buduje z niej ścieżkę nawigacji (F03-KA3, F03-KA6).
  if (akcja === 'zamien') {
    const { playlista, numer, skad } = cel.dataset;
    if (!playlista || !numer) return;
    await idzDo(element, `#zamiennik/${playlista}/${numer}/${skad === 'e3' ? 'e3' : 'e2'}`);
    return;
  }

  if (akcja === 'odswiez') {
    const trasa = window.location.hash || '#playlisty';
    // „Odśwież” na E1 wczytuje wszystko ponownie (A6); gdzie indziej to tylko
    // „Spróbuj ponownie” z komunikatu błędu.
    if (trasa.split('/')[0] === '#playlisty') await pokazPlaylisty(element);
    else await narysuj(element, trasa);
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
