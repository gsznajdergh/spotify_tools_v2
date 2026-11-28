/**
 * Karta F01 — logowanie i wylogowanie przez Spotify.
 *
 * Testy nie potrzebują przeglądarki: moduł logowania ma podstawialne
 * środowisko (pamięć karty i adres strony), a widoki zwracają HTML jako tekst.
 * Wszystko idzie przez atrapę Spotify — żadne zapytanie nie wychodzi poza nią
 * (F00-KA4, N3).
 *
 * Kryteria akceptacji w tym pliku: F01-KA2, F01-KA3, F01-KA4, F01-KA5.
 * F01-KA6 ma własny plik niezmiennika: testy/niezmienniki-N6.test.js.
 * F01-KA1 sprawdza się ręcznie (karta F01, „Jak sprawdzić ręcznie”).
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { wlaczAtrape } from '../src/atrapa/fetch.js';
import { mamToken, zapomnijToken, zapytaj, BladSesji } from '../src/spotify/zapytania.js';
import {
  ADRES_LOGOWANIA,
  PRZEDROSTEK,
  UPRAWNIENIA,
  czyZalogowany,
  daneWPamieciKarty,
  kontoWSesji,
  odbierzPowrot,
  pobierzKonto,
  przygotujLogowanie,
  przywrocSesje,
  srodowiskoPamieci,
  stanLogowania,
  ustawKonfiguracje,
  ustawSrodowisko,
  wyloguj,
} from '../src/spotify/logowanie.js';
import { opiszBlad, wczytajPlaylistyDoSzkieletu } from '../src/main.js';
import { widokE0 } from '../src/widoki/e0.js';
import { widokE1 } from '../src/widoki/e1.js';
import { KOMUNIKATY_LOGOWANIA, dialogSesjaWygasla } from '../src/widoki/sesja.js';

const ADRES_POWROTU = 'http://127.0.0.1:5173/';
/** Token, który zwraca atrapa z `POST /api/token`. */
const TOKEN_ATRAPY = 'atrapa-token-dostepu';

let atrapa;
let srodowisko;

/** Przechodzi całą ścieżkę logowania na atrapie i zwraca wynik powrotu. */
async function zalogujNaAtrapie({ kod = 'atrapa-kod', stan = undefined } = {}) {
  await przygotujLogowanie();
  const powrot = new URL(ADRES_POWROTU);
  powrot.searchParams.set('code', kod);
  powrot.searchParams.set('state', stan ?? stanLogowania() ?? '');
  return odbierzPowrot(powrot.toString());
}

function adresZBledem(blad) {
  const powrot = new URL(ADRES_POWROTU);
  powrot.searchParams.set('error', blad);
  powrot.searchParams.set('state', stanLogowania() ?? '');
  return powrot.toString();
}

beforeEach(() => {
  atrapa = wlaczAtrape({ uzytkownik: 'uzytkownik-a' });
  srodowisko = ustawSrodowisko(srodowiskoPamieci({ adres: ADRES_POWROTU }));
  ustawKonfiguracje({ idKlienta: 'identyfikator-testowy', adresPowrotu: ADRES_POWROTU });
});

afterEach(() => {
  wyloguj();
  ustawSrodowisko(null);
  ustawKonfiguracje(null);
  atrapa.wylacz();
  zapomnijToken();
});

describe('F01 · adres logowania i uprawnienia (docs/plan.md D1, D17)', () => {
  it('prowadzi na stronę Spotify sposobem Authorization Code z PKCE', async () => {
    const adres = new URL(await przygotujLogowanie());

    expect(`${adres.origin}${adres.pathname}`).toBe(ADRES_LOGOWANIA);
    expect(adres.searchParams.get('response_type')).toBe('code');
    expect(adres.searchParams.get('code_challenge_method')).toBe('S256');
    expect(adres.searchParams.get('code_challenge')).toMatch(/^[A-Za-z0-9\-_]{43}$/);
    expect(adres.searchParams.get('redirect_uri')).toBe(ADRES_POWROTU);
    expect(adres.searchParams.get('state')).toBeTruthy();
  });

  it('nie wysyła `code_verifier` do Spotify przy logowaniu — zostaje w pamięci karty', async () => {
    const adres = await przygotujLogowanie();
    const weryfikator = srodowisko.magazyn.getItem(`${PRZEDROSTEK}weryfikator`);

    expect(weryfikator).toBeTruthy();
    expect(adres).not.toContain(weryfikator);
  });

  it('prosi dokładnie o uprawnienia z D17 i o żadne więcej', async () => {
    const adres = new URL(await przygotujLogowanie());
    const poproszone = (adres.searchParams.get('scope') ?? '').split(' ').filter(Boolean);

    expect(poproszone.sort()).toEqual([...UPRAWNIENIA].sort());
    // 5 z F01 + 3 z karty F07 (`streaming`, `user-modify-playback-state`,
    // `user-read-email`) + 2 z karty F09 (`user-library-read`,
    // `user-library-modify`). Każda z tych zmian jest zapowiedziana w D17
    // („`user-library-*` dochodzi w F09, a `streaming` w F07”): to ta sama
    // droga, którą liczba przeszła z 7 na 8 w karcie F07 (D39f). Że e-mail nie
    // trafia do danych konta, pilnuje test „bez e-maila” niżej.
    expect(poproszone).toHaveLength(10);
  });

  it('nie prosi o historię słuchania ani o odczyt stanu odtwarzania', async () => {
    const scope = new URL(await przygotujLogowanie()).searchParams.get('scope') ?? '';

    // `streaming`, `user-modify-playback-state` i `user-read-email` wyszły
    // z tej listy w karcie F07 (D36f, D39f), a `user-library-read`
    // i `user-library-modify` w karcie F09 — Polubione utwory bez nich nie
    // działają (D17). Reszta zostaje zakazana: aplikacja nie czyta historii
    // słuchania ani nie steruje cudzymi urządzeniami (plan 2.13).
    for (const nadmiarowe of [
      'user-read-recently-played',
      'user-top-read',
      'user-read-playback-state',
      'user-follow-read',
      'ugc-image-upload',
    ]) {
      expect(scope).not.toContain(nadmiarowe);
    }
  });

  it('podwójne kliknięcie „Zaloguj przez Spotify” daje jedno przejście do Spotify', async () => {
    const pierwsze = await przygotujLogowanie();
    const drugie = await przygotujLogowanie();

    expect(pierwsze).toBeTruthy();
    expect(drugie).toBeNull();
  });
});

describe('F01-KA2 · odmowa uprawnień na stronie Spotify', () => {
  it('wraca na E0 z komunikatem „Bez dostępu do playlist aplikacja nie może działać.”', async () => {
    await przygotujLogowanie();
    const { wynik } = await odbierzPowrot(adresZBledem('access_denied'));

    expect(wynik).toBe('odmowa');
    expect(KOMUNIKATY_LOGOWANIA.odmowa).toBe('Bez dostępu do playlist aplikacja nie może działać.');
    expect(widokE0({ blad: KOMUNIKATY_LOGOWANIA.odmowa }))
      .toContain('Bez dostępu do playlist aplikacja nie może działać.');
  });

  it('po odmowie nie ma tokenu i nie poszło żadne zapytanie o token', async () => {
    await przygotujLogowanie();
    await odbierzPowrot(adresZBledem('access_denied'));

    expect(czyZalogowany()).toBe(false);
    expect(mamToken()).toBe(false);
    expect(atrapa.zapytania.filter((z) => z.sciezka === '/api/token')).toEqual([]);
  });
});

describe('F01-KA3 · po logowaniu w adresie nie ma tokenu ani kodu, w logach nie ma tokenu (N3)', () => {
  it('kod i `state` znikają z adresu strony', async () => {
    const { wynik } = await zalogujNaAtrapie();

    expect(wynik).toBe('zalogowano');
    const adres = srodowisko.adres();
    expect(adres).not.toContain('code=');
    expect(adres).not.toContain('state=');
    expect(adres).not.toContain('atrapa-kod');
    expect(adres).not.toContain(TOKEN_ATRAPY);
  });

  it('token nie trafia do logów konsoli', async () => {
    const podgladacze = ['log', 'info', 'warn', 'error', 'debug']
      .map((nazwa) => vi.spyOn(console, nazwa).mockImplementation(() => {}));

    try {
      await zalogujNaAtrapie();
      await wczytajPlaylistyDoSzkieletu();

      for (const podgladacz of podgladacze) {
        for (const wywolanie of podgladacz.mock.calls) {
          expect(JSON.stringify(wywolanie)).not.toContain(TOKEN_ATRAPY);
        }
      }
    } finally {
      for (const podgladacz of podgladacze) podgladacz.mockRestore();
    }
  });

  it('token nie trafia do adresu ani parametrów żadnego zapytania', async () => {
    await zalogujNaAtrapie();
    await wczytajPlaylistyDoSzkieletu();

    expect(atrapa.odrzuconeAdresy).toEqual([]);
    for (const zapytanie of atrapa.zapytania) {
      expect(zapytanie.sciezka).not.toContain(TOKEN_ATRAPY);
      for (const wartosc of Object.values(zapytanie.parametry)) {
        expect(String(wartosc)).not.toContain(TOKEN_ATRAPY);
      }
    }
  });

  it('dane konta to tylko identyfikator, nazwa, kraj i Premium — bez e-maila', async () => {
    await zalogujNaAtrapie();
    const konto = await pobierzKonto();

    expect(Object.keys(konto).sort()).toEqual(['id', 'kraj', 'nazwa', 'premium']);
    expect(konto.nazwa).toBe('Użytkownik A');
    expect(konto.kraj).toBe('PL');
    expect(konto.premium).toBe(true);
    expect(JSON.stringify(konto).toLowerCase()).not.toContain('email');
  });

  it('E1 pokazuje nazwę wyświetlaną konta i przycisk „Wyloguj” (karta F01, punkt 3)', async () => {
    await zalogujNaAtrapie();
    const { konto, playlisty } = await wczytajPlaylistyDoSzkieletu();
    const html = widokE1({ playlisty, konto });

    expect(html).toContain('Użytkownik A');
    expect(html).toContain('Wyloguj');
    expect(html).toContain('Nieoficjalne narzędzie, niezwiązane ze Spotify');
  });
});

describe('F01-KA4 · „Wyloguj” usuwa token z przeglądarki', () => {
  it('po wylogowaniu pamięć karty jest pusta, a aplikacja nie ma tokenu', async () => {
    await zalogujNaAtrapie();
    expect(czyZalogowany()).toBe(true);

    wyloguj();

    expect(daneWPamieciKarty()).toEqual({});
    expect(czyZalogowany()).toBe(false);
    expect(mamToken()).toBe(false);
    expect(kontoWSesji()).toBeNull();
  });

  it('po odświeżeniu strony nie ma czego przywrócić — widać E0', async () => {
    await zalogujNaAtrapie();
    wyloguj();

    // Odświeżenie strony = ponowne uruchomienie aplikacji na tej samej karcie.
    expect(przywrocSesje()).toBe(false);
    expect(widokE0()).toContain('Zaloguj przez Spotify');
  });
});

describe('F01-KA5 · wygaśnięcie tokenu w trakcie pracy', () => {
  it('aplikacja odnawia token i kończy zapytanie bez utraty ekranu (wariant z D1)', async () => {
    await zalogujNaAtrapie();
    const zapytaniaOToken = () => atrapa.zapytania.filter((z) => z.sciezka === '/api/token').length;
    const przedOdnowieniem = zapytaniaOToken();

    atrapa.scenariusz('token-wygasl', { razy: 1, sciezka: '/v1/me' });
    const { konto, playlisty } = await wczytajPlaylistyDoSzkieletu();

    expect(konto.nazwa).toBe('Użytkownik A');
    expect(playlisty.length).toBeGreaterThan(0);
    expect(zapytaniaOToken()).toBe(przedOdnowieniem + 1);
    // Sesja trwa dalej: nie ma wylogowania ani powrotu na E0.
    expect(czyZalogowany()).toBe(true);
  });

  it('odnowienie nie zapisuje niczego na playlistach ani w bibliotece (N1)', async () => {
    await zalogujNaAtrapie();
    atrapa.scenariusz('token-wygasl', { razy: 1, sciezka: '/v1/me' });
    await wczytajPlaylistyDoSzkieletu();

    const zapisyWSpotify = atrapa.zapisy.filter((z) => z.sciezka.startsWith('/v1/'));
    expect(zapisyWSpotify).toEqual([]);
  });

  it('gdy odnowienie się nie uda, pokazuje dialog „Sesja wygasła. Zaloguj się ponownie.”', async () => {
    await zalogujNaAtrapie();
    // Bez tokenu odnawiania nie ma czym odnowić — to zachowanie awaryjne z D1.
    srodowisko.magazyn.removeItem(`${PRZEDROSTEK}odnawianie`);
    atrapa.scenariusz('token-wygasl', { razy: Infinity, sciezka: '/v1/me' });

    const powod = await zapytaj('/me').catch((blad) => blad);

    expect(powod).toBeInstanceOf(BladSesji);
    expect(opiszBlad(powod).sesjaWygasla).toBe(true);
    const dialog = dialogSesjaWygasla();
    expect(dialog).toContain('Sesja wygasła. Zaloguj się ponownie.');
    expect(dialog).toContain('Zaloguj się ponownie');
    expect(dialog).toContain('aria-modal="true"');
  });
});

describe('F01 · przypadki brzegowe powrotu ze Spotify', () => {
  it('powrót z błędem Spotify daje „Nie udało się zalogować. Spróbuj ponownie.”', async () => {
    await przygotujLogowanie();
    const { wynik } = await odbierzPowrot(adresZBledem('server_error'));

    expect(wynik).toBe('blad');
    expect(KOMUNIKATY_LOGOWANIA.blad).toBe('Nie udało się zalogować. Spróbuj ponownie.');
    expect(widokE0({ blad: KOMUNIKATY_LOGOWANIA[wynik] }))
      .toContain('Nie udało się zalogować. Spróbuj ponownie.');
  });

  it('powrót, który nie pasuje do logowania z tej karty, nie wymienia kodu na token', async () => {
    const { wynik } = await zalogujNaAtrapie({ stan: 'nie-ten-stan' });

    expect(wynik).toBe('blad');
    expect(czyZalogowany()).toBe(false);
    expect(atrapa.zapytania.filter((z) => z.sciezka === '/api/token')).toEqual([]);
  });

  it('brak połączenia przy wymianie kodu daje komunikat z przyciskiem „Spróbuj ponownie”', async () => {
    atrapa.scenariusz('brak-polaczenia', { razy: 1, sciezka: '/api/token' });
    const { wynik } = await zalogujNaAtrapie();

    expect(wynik).toBe('brak-polaczenia');
    expect(czyZalogowany()).toBe(false);
    const html = widokE0({ blad: KOMUNIKATY_LOGOWANIA[wynik], ponownie: true });
    expect(html).toContain('Brak połączenia ze Spotify. Sprawdź internet i spróbuj ponownie.');
    expect(html).toContain('Spróbuj ponownie');
  });

  it('zwykłe wejście na stronę bez kodu w adresie nic nie robi', async () => {
    const { wynik } = await odbierzPowrot(ADRES_POWROTU);

    expect(wynik).toBe('brak');
    expect(czyZalogowany()).toBe(false);
    expect(atrapa.zapytania).toEqual([]);
  });

  it('błąd logowania nie pokazuje szczegółów technicznych', async () => {
    await przygotujLogowanie();
    const powrot = new URL(ADRES_POWROTU);
    powrot.searchParams.set('error', 'invalid_grant');
    powrot.searchParams.set('error_description', 'Authorization code expired');
    powrot.searchParams.set('state', stanLogowania() ?? '');
    const { wynik } = await odbierzPowrot(powrot.toString());

    const html = widokE0({ blad: KOMUNIKATY_LOGOWANIA[wynik] });
    expect(html).not.toContain('invalid_grant');
    expect(html).not.toContain('Authorization code expired');
    expect(srodowisko.adres()).not.toContain('error');
  });
});
