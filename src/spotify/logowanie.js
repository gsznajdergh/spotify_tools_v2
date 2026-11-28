/**
 * F01 — logowanie i wylogowanie przez Spotify.
 *
 * Sposób logowania: Authorization Code z PKCE, bez żadnego elementu
 * serwerowego i bez sekretu aplikacji w kodzie przeglądarki
 * (docs/plan.md, 2.1 — decyzje D1 i D2; specyfikacja sekcja 7, zasada 4).
 *
 * Gdzie co siedzi:
 * - `code_verifier`, `state`, token dostępu i token odnawiania → `sessionStorage`
 *   tej karty przeglądarki (D2). Nigdy `localStorage`, nigdy ciasteczko,
 *   nigdy adres strony (A10, N3).
 * - dane konta (nazwa wyświetlana, kraj, Premium) → wyłącznie pamięć tego
 *   modułu, bez zapisu w przeglądarce. Token przeżywa odświeżenie strony,
 *   więc konto po odświeżeniu czytamy ponownie z `GET /me`. Dzięki temu
 *   po wylogowaniu nie ma czego czyścić poza tokenem (N6, A10).
 *
 * Ochrona danych (N3): token jedzie tylko w nagłówku `Authorization`
 * (robi to `zapytania.js`) albo w treści zapytania o token. Nie trafia do
 * adresu strony, logów ani komunikatów błędów. E-maila i daty urodzenia
 * aplikacja nie pobiera ani nie odczytuje (specyfikacja sekcja 6).
 */

import {
  zapytaj,
  zapytajOToken,
  ustawToken,
  zapomnijToken,
  ustawOdnawianie,
  BladDostepu,
  BladKontaSpozaListy,
  BladPolaczenia,
  BladSesji,
} from './zapytania.js';

/** Strona Spotify z listą uprawnień. */
export const ADRES_LOGOWANIA = 'https://accounts.spotify.com/authorize';

/** Adres powrotu używany, gdy w ustawieniach nie ma własnego (docs/plan.md, D13). */
export const ADRES_POWROTU_DOMYSLNY = 'http://127.0.0.1:5173/';

/**
 * Uprawnienia, o które prosi aplikacja (docs/plan.md, D17; specyfikacja sekcja 7).
 * Ani jednego nadmiarowego: `user-library-read` i `user-library-modify`
 * dochodzą w F09.
 *
 * Karta F07 dokłada trzy — odsłuch idzie przez Web Playback SDK (plan D36f):
 * - `streaming` — odtwarzanie w przeglądarce przez SDK;
 * - `user-modify-playback-state` — polecenie „odtwórz ten utwór na tym
 *   urządzeniu” (`PUT /me/player/play`); dokumentacja Spotify wymaga go
 *   dla tego wywołania;
 * - `user-read-email` — SDK odrzuca token bez niego (`authentication_error`,
 *   sprawdzone na prawdziwym koncie 28.11.2026, plan D39f). Aplikacja e-maila
 *   NIE odczytuje: `pobierzKonto` bierze z `GET /me` tylko identyfikator,
 *   nazwę, kraj i rodzaj konta (test F01 „bez e-maila”).
 */
export const UPRAWNIENIA_ODSLUCHU = ['streaming', 'user-modify-playback-state', 'user-read-email'];

/**
 * Uprawnienia do Polubionych utworów — dochodzą w karcie F09 (docs/plan.md
 * 2.13, D17). Odczyt obsługuje `GET /me/tracks` i `GET /me/library/contains`,
 * zmiana — `PUT` i `DELETE /me/library`.
 *
 * Spotify nadaje uprawnienia tylko przy logowaniu, więc sesja sprzed tej karty
 * ich nie ma: trzeba się wylogować i zalogować ponownie (D17). Odmowa odczytu
 * Polubionych w takiej sesji ma na E1 własny komunikat (`src/main.js`).
 */
export const UPRAWNIENIA_BIBLIOTEKI = ['user-library-read', 'user-library-modify'];

export const UPRAWNIENIA = [
  'playlist-read-private',
  'playlist-read-collaborative',
  'playlist-modify-private',
  'playlist-modify-public',
  'user-read-private',
  ...UPRAWNIENIA_BIBLIOTEKI,
  ...UPRAWNIENIA_ODSLUCHU,
];

/** Klucze w pamięci karty. Wspólny przedrostek, żeby wylogowanie nic nie pominęło. */
export const PRZEDROSTEK = 'spotify-tools.';
const KLUCZE = {
  weryfikator: `${PRZEDROSTEK}weryfikator`,
  stan: `${PRZEDROSTEK}stan`,
  token: `${PRZEDROSTEK}token`,
  odnawianie: `${PRZEDROSTEK}odnawianie`,
  wazneDo: `${PRZEDROSTEK}wazne-do`,
  // Uprawnienia, które Spotify faktycznie przyznało (pole `scope` odpowiedzi
  // tokenu). Sesja sprzed karty F07 nie ma tu `streaming` — wtedy E4 prosi
  // o ponowne logowanie (karta F07 punkt 6).
  uprawnienia: `${PRZEDROSTEK}uprawnienia`,
};

// ---------------------------------------------------------------------------
// Dostęp do przeglądarki w jednym miejscu
// ---------------------------------------------------------------------------

/**
 * Zastępnik przeglądarki działający w pamięci.
 *
 * Używany w dwóch sytuacjach: w testach (środowisko „node”, bez przeglądarki)
 * oraz zapasowo, gdy `sessionStorage` jest niedostępny. Dzięki temu moduł da
 * się sprawdzić testem bez uruchamiania przeglądarki — tak jak widoki w F00.
 */
export function srodowiskoPamieci({ adres = ADRES_POWROTU_DOMYSLNY } = {}) {
  const pamiec = new Map();
  let biezacy = adres;
  return {
    magazyn: {
      getItem: (klucz) => (pamiec.has(klucz) ? pamiec.get(klucz) : null),
      setItem: (klucz, wartosc) => { pamiec.set(klucz, String(wartosc)); },
      removeItem: (klucz) => { pamiec.delete(klucz); },
      get length() { return pamiec.size; },
      key: (numer) => [...pamiec.keys()][numer] ?? null,
    },
    adres: () => biezacy,
    // Adres względny („/?code=…”) rozwijamy wobec bieżącego — tak samo robi
    // przeglądarka przy `history.replaceState`.
    przejdz: (nowy) => { biezacy = new URL(nowy, biezacy).toString(); },
    zastap: (nowy) => { biezacy = new URL(nowy, biezacy).toString(); },
  };
}

function srodowiskoPrzegladarki() {
  return {
    magazyn: window.sessionStorage,
    adres: () => window.location.href,
    przejdz: (nowy) => { window.location.assign(nowy); },
    // Podmiana adresu bez przeładowania: kod i `state` znikają z paska adresu,
    // a użytkownik nie traci bieżącego ekranu (F01-KA3).
    zastap: (nowy) => { window.history.replaceState({}, '', nowy); },
  };
}

function czyPrzegladarka() {
  try {
    return typeof window !== 'undefined' && Boolean(window.sessionStorage);
  } catch {
    // Przeglądarka z zablokowaną pamięcią karty rzuca błędem przy samym odczycie.
    return false;
  }
}

let srodowisko = czyPrzegladarka() ? srodowiskoPrzegladarki() : srodowiskoPamieci();

/** Podstawia środowisko (testy). Bez argumentu wraca do czystej pamięci. */
export function ustawSrodowisko(nowe = null) {
  srodowisko = nowe ?? srodowiskoPamieci();
  return srodowisko;
}

/**
 * Wszystko, co aplikacja trzyma w pamięci tej karty — do sprawdzenia w teście N6.
 * Zwraca kopię, nie samą pamięć.
 */
export function daneWPamieciKarty() {
  const { magazyn } = srodowisko;
  const wynik = {};
  for (let nr = 0; nr < magazyn.length; nr += 1) {
    const klucz = magazyn.key(nr);
    if (klucz === null) continue;
    wynik[klucz] = magazyn.getItem(klucz);
  }
  return wynik;
}

// ---------------------------------------------------------------------------
// Ustawienia z pliku .env (same nazwy zmiennych — wartości czyta Vite)
// ---------------------------------------------------------------------------

let nadpisaneUstawienia = null;

function zmienneSrodowiska() {
  try {
    return import.meta.env ?? {};
  } catch {
    return {};
  }
}

/** Podstawia ustawienia: tryb atrapy i testy. Wartości nie są sekretem. */
export function ustawKonfiguracje(ustawienia = null) {
  nadpisaneUstawienia = ustawienia;
}

export function idKlienta() {
  if (nadpisaneUstawienia?.idKlienta) return String(nadpisaneUstawienia.idKlienta);
  return String(zmienneSrodowiska().VITE_SPOTIFY_CLIENT_ID ?? '').trim();
}

export function adresPowrotu() {
  if (nadpisaneUstawienia?.adresPowrotu) return String(nadpisaneUstawienia.adresPowrotu);
  const zUstawien = String(zmienneSrodowiska().VITE_SPOTIFY_REDIRECT_URI ?? '').trim();
  return zUstawien || ADRES_POWROTU_DOMYSLNY;
}

// ---------------------------------------------------------------------------
// PKCE
// ---------------------------------------------------------------------------

function base64url(bajty) {
  let znaki = '';
  for (const bajt of bajty) znaki += String.fromCharCode(bajt);
  return btoa(znaki).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

/** Losowy tekst z dozwolonych znaków `code_verifier` (43–128 znaków). */
function losowyTekst(dlugosc = 64) {
  const bajty = new Uint8Array(dlugosc);
  crypto.getRandomValues(bajty);
  return base64url(bajty).slice(0, dlugosc);
}

async function wyzwanie(weryfikator) {
  const skrot = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(weryfikator));
  return base64url(new Uint8Array(skrot));
}

// ---------------------------------------------------------------------------
// Sesja
// ---------------------------------------------------------------------------

let konto = null;
let trwaPrzejscieDoSpotify = false;

/** Dane konta z bieżącej sesji albo null. Nigdy nie zawierają e-maila. */
export function kontoWSesji() {
  return konto;
}

export function czyZalogowany() {
  const token = srodowisko.magazyn.getItem(KLUCZE.token);
  return typeof token === 'string' && token.length > 0;
}

/** Czy Spotify przyznało tej sesji dane uprawnienie (np. `streaming`). */
export function czyMaUprawnienie(nazwa) {
  const przyznane = srodowisko.magazyn.getItem(KLUCZE.uprawnienia) ?? '';
  return przyznane.split(' ').includes(nazwa);
}

/** Czy sesja ma wszystkie uprawnienia potrzebne do odsłuchu (karta F07). */
export function czyMaUprawnieniaOdsluchu() {
  return UPRAWNIENIA_ODSLUCHU.every(czyMaUprawnienie);
}


/**
 * Token dostępu dla Web Playback SDK (karta F07).
 *
 * SDK sam prosi o token, gdy go potrzebuje, i oddaje go tylko serwerom
 * Spotify (plan 2.7, N3). Przeterminowany token najpierw odnawiamy — tak
 * jak robi to warstwa zapytań przy kodzie 401.
 */
export async function tokenDlaOdtwarzacza() {
  if (czyTokenPrzeterminowany()) {
    try {
      return await odnowToken();
    } catch {
      return null;
    }
  }
  return srodowisko.magazyn.getItem(KLUCZE.token);
}

/** Czy token jest już po dacie ważności (zapas 30 s na samo zapytanie). */
export function czyTokenPrzeterminowany() {
  const wazneDo = Number(srodowisko.magazyn.getItem(KLUCZE.wazneDo) ?? 0);
  if (!wazneDo) return false;
  return Date.now() > wazneDo - 30_000;
}

function zapiszToken(odpowiedz) {
  const { magazyn } = srodowisko;
  magazyn.setItem(KLUCZE.token, odpowiedz.access_token);
  // Przy odnawianiu Spotify nie zawsze przysyła nowy token odnawiania —
  // wtedy zostaje poprzedni.
  if (odpowiedz.refresh_token) magazyn.setItem(KLUCZE.odnawianie, odpowiedz.refresh_token);
  const sekundy = Number(odpowiedz.expires_in ?? 0);
  if (sekundy > 0) magazyn.setItem(KLUCZE.wazneDo, String(Date.now() + sekundy * 1000));
  // Przy odnawianiu Spotify może pominąć `scope` — wtedy zostają poprzednie.
  if (typeof odpowiedz.scope === 'string') magazyn.setItem(KLUCZE.uprawnienia, odpowiedz.scope);
  ustawToken(odpowiedz.access_token);
  ustawOdnawianie(odnowToken);
}

function zapomnijZaczeteLogowanie() {
  srodowisko.magazyn.removeItem(KLUCZE.weryfikator);
  srodowisko.magazyn.removeItem(KLUCZE.stan);
  trwaPrzejscieDoSpotify = false;
}

/**
 * Przywraca sesję po odświeżeniu strony: token siedzi w pamięci karty,
 * więc wystarczy podać go warstwie zapytań i podłączyć odnawianie.
 */
export function przywrocSesje() {
  ustawOdnawianie(odnowToken);
  if (!czyZalogowany()) return false;
  ustawToken(srodowisko.magazyn.getItem(KLUCZE.token));
  return true;
}

/** Stan `state` bieżącego logowania — potrzebny trybowi atrapy w `main.js`. */
export function stanLogowania() {
  return srodowisko.magazyn.getItem(KLUCZE.stan);
}

/**
 * Buduje adres strony Spotify z listą uprawnień i zapisuje `code_verifier`.
 *
 * Zwraca `null`, gdy przejście do Spotify już trwa — to blokada podwójnego
 * kliknięcia „Zaloguj przez Spotify” (karta F01, przypadki brzegowe).
 */
export async function przygotujLogowanie() {
  if (trwaPrzejscieDoSpotify) return null;
  trwaPrzejscieDoSpotify = true;

  const weryfikator = losowyTekst();
  const stan = losowyTekst(32);
  srodowisko.magazyn.setItem(KLUCZE.weryfikator, weryfikator);
  srodowisko.magazyn.setItem(KLUCZE.stan, stan);

  const adres = new URL(ADRES_LOGOWANIA);
  adres.searchParams.set('client_id', idKlienta());
  adres.searchParams.set('response_type', 'code');
  adres.searchParams.set('redirect_uri', adresPowrotu());
  adres.searchParams.set('scope', UPRAWNIENIA.join(' '));
  adres.searchParams.set('code_challenge_method', 'S256');
  adres.searchParams.set('code_challenge', await wyzwanie(weryfikator));
  adres.searchParams.set('state', stan);
  return adres.toString();
}

/** Przechodzi na stronę Spotify. Zwraca adres albo null przy drugim kliknięciu. */
export async function zalogujPrzezSpotify() {
  const adres = await przygotujLogowanie();
  if (!adres) return null;
  srodowisko.przejdz(adres);
  return adres;
}

/**
 * Usuwa z adresu strony wszystko, co przyszło ze Spotify: `code`, `state`
 * i `error`. Po zalogowaniu w pasku adresu nie zostaje ani kod, ani token
 * (F01-KA3, N3). Robione przez podmianę adresu, więc bez utraty ekranu.
 */
function posprzatajAdres(url) {
  const czysty = new URL(url.toString());
  for (const nazwa of ['code', 'state', 'error', 'error_description']) {
    czysty.searchParams.delete(nazwa);
  }
  srodowisko.zastap(`${czysty.pathname}${czysty.search}${czysty.hash}`);
}

/**
 * Obsługuje powrót ze strony Spotify.
 *
 * @returns {Promise<{wynik: string}>} jedno z:
 *  - `brak` — w adresie nie ma nic ze Spotify (zwykłe wejście na stronę),
 *  - `zalogowano` — token dostępu jest w pamięci karty,
 *  - `odmowa` — użytkownik nie zgodził się na uprawnienia (F01-KA2),
 *  - `blad` — błąd Spotify albo nieważny kod (karta F01, przypadki brzegowe),
 *  - `brak-polaczenia` — nie udało się dotrzeć do Spotify.
 */
export async function odbierzPowrot(adresWejsciowy = srodowisko.adres()) {
  const url = new URL(adresWejsciowy);
  const kod = url.searchParams.get('code');
  const bladZeSpotify = url.searchParams.get('error');
  const stan = url.searchParams.get('state');

  if (!kod && !bladZeSpotify) return { wynik: 'brak' };

  posprzatajAdres(url);
  trwaPrzejscieDoSpotify = false;

  if (bladZeSpotify) {
    zapomnijZaczeteLogowanie();
    // „access_denied” to odmowa uprawnień; każdy inny powód to zwykły błąd.
    return { wynik: bladZeSpotify === 'access_denied' ? 'odmowa' : 'blad' };
  }

  const oczekiwanyStan = srodowisko.magazyn.getItem(KLUCZE.stan);
  const weryfikator = srodowisko.magazyn.getItem(KLUCZE.weryfikator);
  if (!oczekiwanyStan || !weryfikator || stan !== oczekiwanyStan) {
    // Powrót nie pasuje do logowania zaczętego w tej karcie — nie wymieniamy kodu.
    zapomnijZaczeteLogowanie();
    return { wynik: 'blad' };
  }

  try {
    const odpowiedz = await zapytajOToken({
      grant_type: 'authorization_code',
      code: kod,
      redirect_uri: adresPowrotu(),
      client_id: idKlienta(),
      code_verifier: weryfikator,
    });
    if (!odpowiedz?.access_token) {
      zapomnijZaczeteLogowanie();
      return { wynik: 'blad' };
    }
    zapiszToken(odpowiedz);
    zapomnijZaczeteLogowanie();
    return { wynik: 'zalogowano' };
  } catch (powod) {
    zapomnijZaczeteLogowanie();
    if (powod instanceof BladPolaczenia) return { wynik: 'brak-polaczenia' };
    return { wynik: 'blad' };
  }
}

/**
 * Odnawia token dostępu bez ponownego logowania (F01-KA5, wariant z D1:
 * „aplikacja odnawia go bez utraty bieżącego ekranu”).
 *
 * Podłączane do `zapytania.js` przez `ustawOdnawianie()`: przy kodzie 401
 * warstwa zapytań wywołuje tę funkcję i powtarza zapytanie z nowym tokenem.
 * Gdy odnowienie się nie uda, `zapytania.js` zgłasza `BladSesji`, a aplikacja
 * pokazuje dialog „Sesja wygasła” — zachowanie awaryjne z D1.
 */
export async function odnowToken() {
  const tokenOdnawiania = srodowisko.magazyn.getItem(KLUCZE.odnawianie);
  if (!tokenOdnawiania) throw new BladSesji();

  const odpowiedz = await zapytajOToken({
    grant_type: 'refresh_token',
    refresh_token: tokenOdnawiania,
    client_id: idKlienta(),
  });
  if (!odpowiedz?.access_token) throw new BladSesji();
  zapiszToken(odpowiedz);
  return odpowiedz.access_token;
}

/**
 * Odczytuje dane konta z `GET /me` (specyfikacja sekcja 6: identyfikator,
 * nazwa wyświetlana, kraj, Premium). E-maila i daty urodzenia nie czytamy —
 * nawet gdyby Spotify je przysłało.
 */
export async function pobierzKonto() {
  let dane;
  try {
    dane = await zapytaj('/me');
  } catch (powod) {
    // 403 na `GET /me` = konto spoza listy dostępu w panelu Spotify (F08-KA3,
    // D45f). Odmowa uprawnień tu nie występuje: `/me` nie wymaga żadnego.
    if (powod instanceof BladDostepu) throw new BladKontaSpozaListy();
    throw powod;
  }
  konto = {
    id: dane.id,
    nazwa: dane.display_name || dane.id,
    kraj: dane.country ?? null,
    premium: dane.product === 'premium',
  };
  return konto;
}

/**
 * Wylogowanie: token i wszystko, co aplikacja zapisała w tej karcie, znika
 * (N6). Czyścimy po przedrostku, więc nowy klucz dodany w przyszłej karcie
 * też zostanie usunięty.
 */
export function wyloguj() {
  const { magazyn } = srodowisko;
  const doUsuniecia = [];
  for (let nr = 0; nr < magazyn.length; nr += 1) {
    const klucz = magazyn.key(nr);
    if (typeof klucz === 'string' && klucz.startsWith(PRZEDROSTEK)) doUsuniecia.push(klucz);
  }
  for (const klucz of doUsuniecia) magazyn.removeItem(klucz);

  konto = null;
  trwaPrzejscieDoSpotify = false;
  zapomnijToken();
}
