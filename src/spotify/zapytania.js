/**
 * Jedyne miejsce w aplikacji, które wywołuje `fetch` (docs/plan.md, sekcja 3).
 *
 * Tu jest: nagłówek z tokenem, obsługa 429 z `Retry-After` i `QUOTA_EXCEEDED`,
 * obsługa 401 (odnowienie tokenu) i braku połączenia. Od karty F01 także
 * zapytanie o token (`zapytajOToken`), bo i ono woła `fetch` — reguła „jedyne
 * miejsce z `fetch`” zostaje w ten sposób nienaruszona. Dzięki temu atrapa
 * podstawiona pod `fetch` obsługuje w testach dokładnie ten sam kod, co produkcja.
 *
 * Ochrona danych (N3): token jedzie wyłącznie w nagłówku `Authorization`.
 * Nigdy nie trafia do adresu URL, do nazwy pliku ani do treści błędu —
 * pilnuje tego test w `testy/niezmienniki-N3.test.js`.
 */

export const ADRES_API = 'https://api.spotify.com/v1';

/** Punkt wymiany kodu na token (F01, PKCE — docs/plan.md, 2.1). */
export const ADRES_TOKENU = 'https://accounts.spotify.com/api/token';

let token = null;
let odnowTokenu = null;

/** Zapisuje token na czas sesji w pamięci modułu. Trwałe przechowanie robi F01. */
export function ustawToken(nowy) {
  token = nowy;
}

export function zapomnijToken() {
  token = null;
}

/** Czy aplikacja ma token — bez pokazywania samego tokenu. */
export function mamToken() {
  return typeof token === 'string' && token.length > 0;
}

/**
 * Podłącza sposób odnawiania tokenu (dostarcza go F01).
 * Funkcja ma zwrócić nowy token dostępu albo rzucić błędem.
 */
export function ustawOdnawianie(funkcja) {
  odnowTokenu = funkcja;
}

// ---------------------------------------------------------------------------
// Błędy — każdy z komunikatem po polsku, bez kodów technicznych
// ---------------------------------------------------------------------------

export class BladSpotify extends Error {
  constructor(komunikat, { status = null, powod = null } = {}) {
    super(komunikat);
    this.name = 'BladSpotify';
    this.status = status;
    this.powod = powod;
  }
}

/** Brak internetu albo Spotify nieosiągalne. Komunikat ustalony w specyfikacji, sekcja 9. */
export class BladPolaczenia extends BladSpotify {
  constructor() {
    super('Brak połączenia ze Spotify. Sprawdź internet i spróbuj ponownie.');
    this.name = 'BladPolaczenia';
  }
}

/** Token wygasł i nie udało się go odnowić — ekran „Sesja wygasła” (F01). */
export class BladSesji extends BladSpotify {
  constructor() {
    super('Sesja wygasła. Zaloguj się ponownie.', { status: 401 });
    this.name = 'BladSesji';
  }
}

/** Spotify odmówiło dostępu: brak uprawnienia albo konto spoza listy dostępu (F08). */
export class BladDostepu extends BladSpotify {
  constructor(komunikat = 'Spotify odmówiło dostępu do tych danych.') {
    super(komunikat, { status: 403 });
    this.name = 'BladDostepu';
  }
}

/**
 * Konto spoza listy dostępu aplikacji w panelu Spotify (karta F08, F08-KA3).
 *
 * W trybie deweloperskim Spotify wpuszcza takie konto na stronę logowania
 * i wydaje token, ale już pierwsze zapytanie `GET /me` kończy się kodem 403
 * (docs/plan.md 2.12, D45f). `GET /me` nie wymaga żadnego dodatkowego
 * uprawnienia, więc 403 na tym zapytaniu może znaczyć tylko brak dostępu
 * konta — rozpoznaje to `pobierzKonto` w `logowanie.js`, nie ta warstwa.
 * Tekst przepisany z F08-KA3 co do znaku.
 */
export class BladKontaSpozaListy extends BladDostepu {
  constructor() {
    super('Twoje konto nie ma jeszcze dostępu do aplikacji. Poproś właściciela o dodanie.');
    this.name = 'BladKontaSpozaListy';
  }
}

/** Za dużo zapytań w krótkim czasie — po odczekaniu `Retry-After` warto ponowić. */
export class BladLimitu extends BladSpotify {
  constructor(poSekundach) {
    super('Spotify poprosiło o chwilę przerwy. Spróbuj ponownie za moment.', { status: 429 });
    this.name = 'BladLimitu';
    this.poSekundach = poSekundach;
  }
}

/** Wyczerpany przydział zapytań aplikacji — ponawianie nic nie da (docs/plan.md, 2.6). */
export class BladPrzydzialu extends BladSpotify {
  constructor() {
    super('Aplikacja wykorzystała dzienny limit zapytań do Spotify. Spróbuj później.', {
      status: 429,
      powod: 'QUOTA_EXCEEDED',
    });
    this.name = 'BladPrzydzialu';
  }
}

/** Playlista zmieniła się od wczytania (A5, D9). */
export class BladZmienionejPlaylisty extends BladSpotify {
  constructor() {
    super('Playlista zmieniła się od wczytania.', { status: 409 });
    this.name = 'BladZmienionejPlaylisty';
  }
}

/** Spotify nie przyjęło zmiany. */
export class BladZapisu extends BladSpotify {
  constructor(status) {
    super('Nie udało się zapisać zmiany w Spotify.', { status });
    this.name = 'BladZapisu';
  }
}

// ---------------------------------------------------------------------------

const domyslneOdczekaj = (ms) => new Promise((gotowe) => { setTimeout(gotowe, ms); });

/**
 * Wysyła jedno zapytanie do Spotify Web API.
 *
 * @param {string} sciezka — np. „/me” albo „/playlists/pl-poranek/items”
 * @param {object} opcje
 * @param {string} opcje.metoda — GET (domyślnie), POST, PUT, DELETE
 * @param {object} opcje.parametry — parametry adresu; pominięte, gdy są puste
 * @param {object} opcje.cialo — treść zapytania, zamieniana na JSON
 * @param {number} opcje.ponowienia — ile razy ponowić po 429 (domyślnie 2)
 * @param {Function} opcje.odczekaj — wstrzykiwane czekanie; w testach bez prawdziwej zwłoki
 * @returns {Promise<object|null>} treść odpowiedzi albo null, gdy odpowiedź jest pusta
 */
export async function zapytaj(sciezka, {
  metoda = 'GET',
  parametry = {},
  cialo = null,
  ponowienia = 2,
  odczekaj = domyslneOdczekaj,
  _odnowionoJuz = false,
} = {}) {
  if (!mamToken()) throw new BladSesji();

  const url = new URL(`${ADRES_API}${sciezka}`);
  for (const [nazwa, wartosc] of Object.entries(parametry)) {
    if (wartosc === undefined || wartosc === null || wartosc === '') continue;
    url.searchParams.set(nazwa, String(wartosc));
  }

  const naglowki = { Authorization: `Bearer ${token}` };
  if (cialo !== null) naglowki['Content-Type'] = 'application/json';

  let odpowiedz;
  try {
    odpowiedz = await fetch(url.toString(), {
      method: metoda,
      headers: naglowki,
      ...(cialo === null ? {} : { body: JSON.stringify(cialo) }),
    });
  } catch {
    // Prawdziwy `fetch` odrzuca obietnicę tylko wtedy, gdy nie dotarł do serwera.
    throw new BladPolaczenia();
  }

  if (odpowiedz.ok) return await trescOdpowiedzi(odpowiedz);

  const tresc = await trescOdpowiedzi(odpowiedz).catch(() => null);
  const status = odpowiedz.status;

  if (status === 401) {
    if (odnowTokenu && !_odnowionoJuz) {
      let nowy;
      try {
        nowy = await odnowTokenu();
      } catch {
        throw new BladSesji();
      }
      if (!nowy) throw new BladSesji();
      ustawToken(nowy);
      return zapytaj(sciezka, { metoda, parametry, cialo, ponowienia, odczekaj, _odnowionoJuz: true });
    }
    throw new BladSesji();
  }

  if (status === 403) throw new BladDostepu();

  if (status === 429) {
    if (tresc?.error?.reason === 'QUOTA_EXCEEDED') throw new BladPrzydzialu();
    const poSekundach = Number(odpowiedz.headers.get('retry-after') ?? 1);
    if (ponowienia > 0) {
      await odczekaj(poSekundach * 1000);
      return zapytaj(sciezka, {
        metoda, parametry, cialo, ponowienia: ponowienia - 1, odczekaj, _odnowionoJuz,
      });
    }
    throw new BladLimitu(poSekundach);
  }

  if (status === 409) throw new BladZmienionejPlaylisty();

  if (metoda !== 'GET') throw new BladZapisu(status);

  throw new BladSpotify('Nie udało się odczytać danych ze Spotify.', { status });
}

/**
 * Wymienia dane logowania na token (F01): kod autoryzacji na token dostępu
 * albo token odnawiania na nowy token dostępu.
 *
 * Zapytanie idzie na `accounts.spotify.com`, nie na Web API, i nie ma nagłówka
 * `Authorization` — PKCE nie używa sekretu aplikacji (specyfikacja sekcja 7,
 * zasada 4). Treści odpowiedzi błędnej nie przepisujemy do komunikatu: mogłaby
 * zawierać szczegóły techniczne albo wartości z zapytania (zasada 6, N3).
 *
 * @param {object} parametry — pola zapytania, np. `grant_type`, `code`, `client_id`
 * @returns {Promise<object|null>} treść odpowiedzi Spotify
 */
export async function zapytajOToken(parametry) {
  let odpowiedz;
  try {
    odpowiedz = await fetch(ADRES_TOKENU, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(parametry).toString(),
    });
  } catch {
    throw new BladPolaczenia();
  }

  if (!odpowiedz.ok) {
    throw new BladSpotify('Nie udało się zalogować. Spróbuj ponownie.', { status: odpowiedz.status });
  }

  return await trescOdpowiedzi(odpowiedz);
}

async function trescOdpowiedzi(odpowiedz) {
  if (odpowiedz.status === 204) return null;
  const tekst = await odpowiedz.text();
  if (!tekst) return null;
  try {
    return JSON.parse(tekst);
  } catch {
    return null;
  }
}
