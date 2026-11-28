/**
 * Karta F07 — odsłuch wersji w aplikacji przed wyborem (E4), w wersji
 * z prototypu v5 (plan D36f–D38f, 28.11.2026).
 *
 * Kryteria: F07-KA1 … F07-KA6 i F07-KA8 … F07-KA11, pasek odtwarzacza (pauza, ±10 s, suwak, ■,
 * koniec utworu), wybór całym wierszem z zieloną ramką, brak linku
 * „PLAY ON SPOTIFY”, brak uprawnień do odtwarzania, silnik SDK na udawanym
 * `Spotify.Player`. F07-KA7 jest ręczne — dźwięku na prawdziwym koncie nie
 * sprawdzi żaden test.
 *
 * Wszystko idzie przez atrapę odtwarzacza z karty F00 (owiniętą w
 * `silnikNaAtrapie`) i atrapę Spotify pod `fetch` (F00-KA4, N3).
 *
 * „Wersja 2” i „wersja 4” z karty to indeksy na liście wersji pozycji
 * z danych startowych — nie wpisane na sztywno (plan sekcja 6, P9).
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { wlaczAtrape, DOMENY_SPOTIFY } from '../src/atrapa/fetch.js';
import { daneStartowe } from '../src/atrapa/dane-startowe.js';
import { utworzAtrapeOdtwarzacza } from '../src/atrapa/odtwarzacz.js';
import { ustawToken, zapomnijToken } from '../src/spotify/zapytania.js';
import { wczytajWszystko } from '../src/spotify/playlisty.js';
import { szukajZamiennikow } from '../src/spotify/szukanie.js';
import {
  ADRES_SKRYPTU_SDK,
  BladBrakuPremium,
  BladBrakuUprawnien,
  BladOdtwarzania,
  SKOK_PRZEWIJANIA_MS,
  czyOdsluchMozliwy,
  opisPrzyczyny,
  odtworzWersje,
  przelaczPauze,
  przewinDo,
  przewinO,
  silnikNaAtrapie,
  silnikSdk,
  stanOdsluchu,
  ustawFabrykeSilnika,
  ustawSilnikOdsluchu,
  ustawSluchaczaOdsluchu,
  zacznijPrzewijanie,
  zapomnijOdsluch,
  zatrzymajOdsluch,
} from '../src/spotify/odtwarzacz.js';
import {
  ETYKIETA_ODTWARZANIE,
  ETYKIETA_WSTRZYMANO,
  ETYKIETA_WYBRANO,
  KOMUNIKAT_BLEDU_ODSLUCHU,
  KOMUNIKAT_BRAK_PREMIUM,
  KOMUNIKAT_BRAK_UPRAWNIEN_ODSLUCHU,
  formatCzasu,
  kluczWersji,
  widokE4,
} from '../src/widoki/e4.js';
import { DOPISEK_A16 } from '../src/widoki/sesja.js';
import {
  kliknieto,
  narysuj,
  odsluchajWersje,
  sterujOdsluchem,
  wybierzWersje,
} from '../src/main.js';
import {
  odbierzPowrot,
  przygotujLogowanie,
  srodowiskoPamieci,
  stanLogowania,
  ustawKonfiguracje,
  ustawSrodowisko,
  wyloguj,
} from '../src/spotify/logowanie.js';

const TOKEN = 'atrapa-token-dostepu';
const KONTO_PREMIUM = { kraj: 'PL', premium: true };
const KONTO_BEZ_PREMIUM = { kraj: 'PL', premium: false };

let atrapa;
let atrapaOdtwarzacza;
let silnik;
let teraz;

beforeEach(() => {
  atrapa = wlaczAtrape({ uzytkownik: 'uzytkownik-a', dane: daneStartowe() });
  ustawToken(TOKEN);
  teraz = 1_000_000;
  atrapaOdtwarzacza = utworzAtrapeOdtwarzacza({ premium: true });
  silnik = silnikNaAtrapie(atrapaOdtwarzacza, { zegar: () => teraz });
  ustawSilnikOdsluchu(silnik);
});

afterEach(() => {
  atrapa?.wylacz?.();
  zapomnijToken();
  zapomnijOdsluch();
  ustawSilnikOdsluchu(null);
  ustawFabrykeSilnika(null);
  ustawSluchaczaOdsluchu(null);
});

// ---------------------------------------------------------------------------
// Pomocnicze
// ---------------------------------------------------------------------------

/** Pozycja z największą liczbą wersji w danych startowych (źródło danych, nie oczekiwany wynik). */
async function pozycjaZWersjami() {
  const { playlisty } = await wczytajWszystko({ odczekaj: async () => {} });
  let najlepsza = null;
  for (const playlista of playlisty) {
    for (const p of playlista.pozycje ?? []) {
      if (!p.utwor || p.utwor.dostepny !== false) continue;
      const { wersje } = await szukajZamiennikow({ utwor: p.utwor, konto: KONTO_PREMIUM });
      if (!najlepsza || wersje.length > najlepsza.wersje.length) {
        najlepsza = { playlista, numer: p.numer, utwor: p.utwor, wersje };
      }
    }
  }
  return najlepsza;
}

function ekranE4({ pozycja, konto = KONTO_PREMIUM, wybrana = null, odsluch, uprawnieniaOdsluchu = true }) {
  return widokE4({
    playlista: pozycja.playlista,
    numer: pozycja.numer,
    utwor: pozycja.utwor,
    wersje: pozycja.wersje,
    wybrana,
    konto,
    odsluch: odsluch === undefined ? stanOdsluchu() : odsluch,
    uprawnieniaOdsluchu,
  });
}

/** Wiersz konkretnej wersji (wiersz nie ma zagnieżdżonych `<div>`). */
function wiersz(html, adres) {
  const wzorzec = new RegExp(`<div class="wersja[^"]*" data-akcja="wybierz-wiersz" data-wersja="${adres}">[\\s\\S]*?</div>`);
  return html.match(wzorzec)?.[0] ?? '';
}

function przyciskOdsluchu(html, adres) {
  return html.match(new RegExp(`<button[^>]*data-wersja="${adres}"[\\s\\S]*?</button>`))?.[0] ?? '';
}

function pasek(html) {
  return html.match(/<section class="odtwarzacz"[\s\S]*?<\/section>/)?.[0] ?? '';
}

function przyciskPaska(html, akcja) {
  return pasek(html).match(new RegExp(`<button[^>]*data-akcja="${akcja}"[\\s\\S]*?</button>`))?.[0] ?? '';
}

function przyciskZapisu(html) {
  return html.match(/<button[^>]*data-akcja="zapisz-zamiane"[\s\S]*?<\/button>/)?.[0] ?? '';
}

/** Polecenia, które dotarły do atrapy odtwarzacza F00 (odtwórz / zatrzymaj). */
function poleceniaAtrapy() {
  return atrapaOdtwarzacza.stan().polecenia;
}

function polecenia() {
  return silnik.dziennik.map((p) => p.polecenie);
}

/** Zmiany danych użytkownika (N1) — bez wymiany kodu na token przy logowaniu. */
function zapisyDanych() {
  return atrapa.zapisy.filter((z) => z.sciezka !== '/api/token');
}

function atrapaElementu() {
  return { innerHTML: '', querySelector: () => null, insertAdjacentHTML() {} };
}

// ---------------------------------------------------------------------------

describe('F07-KA1 · Premium: ▶ przy wersji 2 odtwarza ją', () => {
  it('atrapa odtwarzacza dostaje polecenie odtworzenia wersji 2 — i nic więcej', async () => {
    const pozycja = await pozycjaZWersjami();
    const w2 = pozycja.wersje[1];

    await odtworzWersje(w2.adres, { konto: KONTO_PREMIUM });

    expect(poleceniaAtrapy()).toEqual([{ polecenie: 'odtworz', adresUtworu: w2.adres }]);
    expect(JSON.stringify(poleceniaAtrapy())).not.toContain(TOKEN);
  });

  it('wiersz wersji 2 pokazuje „Odtwarzanie…” i pauzę na zielonym kole; pozostałe ▶', async () => {
    const pozycja = await pozycjaZWersjami();
    const w2 = pozycja.wersje[1];
    await odtworzWersje(w2.adres, { konto: KONTO_PREMIUM, dlugoscMs: w2.czasMs });

    const html = ekranE4({ pozycja });
    expect(wiersz(html, w2.adres)).toContain(ETYKIETA_ODTWARZANIE);
    expect(przyciskOdsluchu(html, w2.adres)).toContain('przycisk-odsluch--gra');
    expect(przyciskOdsluchu(html, w2.adres)).toContain('aria-label="Pauza:');
    expect(html.split(ETYKIETA_ODTWARZANIE)).toHaveLength(2);

    for (const inna of pozycja.wersje.filter((w) => w.adres !== w2.adres)) {
      expect(przyciskOdsluchu(html, inna.adres)).toContain('aria-label="Odsłuchaj:');
      expect(przyciskOdsluchu(html, inna.adres)).not.toContain('przycisk-odsluch--gra');
    }
  });

  it('pasek odtwarzacza pokazuje tytuł, wykonawcę · album · rok, czas i dopisek A16', async () => {
    const pozycja = await pozycjaZWersjami();
    const w2 = pozycja.wersje[1];
    await odtworzWersje(w2.adres, { konto: KONTO_PREMIUM, dlugoscMs: w2.czasMs });

    const p = pasek(ekranE4({ pozycja }));
    expect(p).toContain(w2.tytul);
    expect(p).toContain(`${w2.wykonawcy.join(', ')} · ${w2.album} · ${w2.rok}`);
    expect(p).toContain(formatCzasu(w2.czasMs));
    expect(p).toContain(DOPISEK_A16);
    for (const akcja of ['przewin-wstecz', 'przelacz-pauze', 'przewin-naprzod', 'zamknij-odtwarzacz']) {
      expect(przyciskPaska(p, akcja)).not.toBe('');
    }
    expect(p).toContain('id="odtwarzacz-suwak"');
  });

  it('bez odsłuchu pasek nie istnieje', async () => {
    const pozycja = await pozycjaZWersjami();
    expect(pasek(ekranE4({ pozycja }))).toBe('');
  });
});

describe('F07-KA2 · ▶ przy wersji 4 zabiera odtwarzanie wersji 2; wybór bez zmian', () => {
  it('gra wersja 4, wersja 2 wraca na ▶', async () => {
    const pozycja = await pozycjaZWersjami();
    const [, w2, , w4] = pozycja.wersje;

    await odtworzWersje(w2.adres, { konto: KONTO_PREMIUM });
    await odtworzWersje(w4.adres, { konto: KONTO_PREMIUM });

    expect(stanOdsluchu().adresUtworu).toBe(w4.adres);
    const html = ekranE4({ pozycja });
    expect(wiersz(html, w4.adres)).toContain(ETYKIETA_ODTWARZANIE);
    expect(wiersz(html, w2.adres)).not.toContain(ETYKIETA_ODTWARZANIE);
    expect(pasek(html)).toContain(w4.album);
  });

  it('wybór zostaje na wersji 1', async () => {
    const pozycja = await pozycjaZWersjami();
    const wybrana = kluczWersji(pozycja.wersje[0]);
    await odtworzWersje(pozycja.wersje[1].adres, { konto: KONTO_PREMIUM });
    await odtworzWersje(pozycja.wersje[3].adres, { konto: KONTO_PREMIUM });

    const html = ekranE4({ pozycja, wybrana });
    expect(html.match(/checked/g)).toHaveLength(1);
    expect(wiersz(html, wybrana)).toContain('checked');
  });
});

describe('F07-KA8 · pauza i wznowienie (prototyp v5)', () => {
  it('▶ przy grającej wersji wstrzymuje ją; wiersz „Wstrzymano”, pasek „Wznów”', async () => {
    const pozycja = await pozycjaZWersjami();
    const w2 = pozycja.wersje[1];
    await odtworzWersje(w2.adres, { konto: KONTO_PREMIUM });

    await odtworzWersje(w2.adres, { konto: KONTO_PREMIUM });

    expect(polecenia()).toEqual(['odtworz', 'wstrzymaj']);
    const html = ekranE4({ pozycja });
    expect(wiersz(html, w2.adres)).toContain(ETYKIETA_WSTRZYMANO);
    expect(przyciskOdsluchu(html, w2.adres)).toContain('aria-label="Wznów:');
    expect(przyciskPaska(html, 'przelacz-pauze')).toContain('aria-label="Wznów:');
  });

  it('przycisk pauzy na pasku wznawia tę samą wersję, bez ponownego „odtwórz”', async () => {
    const pozycja = await pozycjaZWersjami();
    await odtworzWersje(pozycja.wersje[1].adres, { konto: KONTO_PREMIUM });
    await przelaczPauze();
    await przelaczPauze();

    expect(polecenia()).toEqual(['odtworz', 'wstrzymaj', 'wznow']);
    expect(poleceniaAtrapy().filter((p) => p.polecenie === 'odtworz')).toHaveLength(1);
    expect(stanOdsluchu().wstrzymany).toBe(false);
  });
});

describe('F07-KA9 · przewijanie o 10 s i suwakiem', () => {
  it('10⟳ przewija o 10 s od bieżącej pozycji odtwarzacza', async () => {
    const pozycja = await pozycjaZWersjami();
    const w = pozycja.wersje[1];
    await odtworzWersje(w.adres, { konto: KONTO_PREMIUM, dlugoscMs: 200_000 });
    teraz += 12_000;

    await przewinO(SKOK_PRZEWIJANIA_MS);

    expect(silnik.dziennik.at(-1)).toEqual({ polecenie: 'przewin', pozycjaMs: 22_000 });
    expect(stanOdsluchu().pozycjaMs).toBe(22_000);
  });

  it('⟲10 na początku utworu nie schodzi poniżej zera', async () => {
    const pozycja = await pozycjaZWersjami();
    await odtworzWersje(pozycja.wersje[1].adres, { konto: KONTO_PREMIUM, dlugoscMs: 200_000 });
    teraz += 3_000;

    await przewinO(-SKOK_PRZEWIJANIA_MS);

    expect(silnik.dziennik.at(-1)).toEqual({ polecenie: 'przewin', pozycjaMs: 0 });
  });

  it('suwak przewija dopiero po puszczeniu i nie dalej niż pół sekundy przed koniec', async () => {
    const pozycja = await pozycjaZWersjami();
    await odtworzWersje(pozycja.wersje[1].adres, { konto: KONTO_PREMIUM, dlugoscMs: 200_000 });

    zacznijPrzewijanie(150_000);
    expect(polecenia()).toEqual(['odtworz']);
    expect(stanOdsluchu().przewijanie).toBe(true);

    await przewinDo(200_000);
    expect(silnik.dziennik.at(-1)).toEqual({ polecenie: 'przewin', pozycjaMs: 199_500 });
    expect(stanOdsluchu().przewijanie).toBe(false);
  });

  it('zanim dźwięk ruszy, ⟲10, 10⟳ i suwak są nieaktywne', async () => {
    const pozycja = await pozycjaZWersjami();
    const w = pozycja.wersje[1];
    const odsluch = { ...stanOdsluchu(), adresUtworu: w.adres, odtwarza: true, wystartowal: false };

    const html = ekranE4({ pozycja, odsluch });
    expect(przyciskPaska(html, 'przewin-wstecz')).toContain('disabled');
    expect(przyciskPaska(html, 'przewin-naprzod')).toContain('disabled');
    expect(pasek(html).match(/<input[^>]*id="odtwarzacz-suwak"[^>]*>/)?.[0]).toContain('disabled');
    expect(przyciskPaska(html, 'przelacz-pauze')).not.toContain('disabled');
  });
});

describe('F07 · ■ na pasku i koniec utworu', () => {
  it('■ zatrzymuje odsłuch i zabiera pasek', async () => {
    const pozycja = await pozycjaZWersjami();
    await odtworzWersje(pozycja.wersje[1].adres, { konto: KONTO_PREMIUM });

    await zatrzymajOdsluch();

    expect(poleceniaAtrapy().map((p) => p.polecenie)).toEqual(['odtworz', 'zatrzymaj']);
    const html = ekranE4({ pozycja });
    expect(pasek(html)).toBe('');
    expect(html).not.toContain(ETYKIETA_ODTWARZANIE);
  });

  it('koniec utworu (pauza na pozycji 0) zamyka odsłuch i powiadamia aplikację', async () => {
    const pozycja = await pozycjaZWersjami();
    let powiadomienia = 0;
    ustawSluchaczaOdsluchu(() => { powiadomienia += 1; });
    await odtworzWersje(pozycja.wersje[1].adres, { konto: KONTO_PREMIUM, dlugoscMs: 200_000 });
    const przed = powiadomienia;

    silnik.zglos({ typ: 'zmiana', pozycjaMs: 0, dlugoscMs: 200_000, wstrzymany: true });

    expect(stanOdsluchu().odtwarza).toBe(false);
    expect(powiadomienia).toBeGreaterThan(przed);
    expect(pasek(ekranE4({ pozycja }))).toBe('');
  });

  it('pauza z innego urządzenia w środku utworu daje „Wstrzymano”, nie koniec', async () => {
    const pozycja = await pozycjaZWersjami();
    const w = pozycja.wersje[1];
    await odtworzWersje(w.adres, { konto: KONTO_PREMIUM, dlugoscMs: 200_000 });

    silnik.zglos({ typ: 'zmiana', pozycjaMs: 60_000, dlugoscMs: 200_000, wstrzymany: true });

    expect(stanOdsluchu().odtwarza).toBe(true);
    expect(stanOdsluchu().wstrzymany).toBe(true);
    expect(wiersz(ekranE4({ pozycja }), w.adres)).toContain(ETYKIETA_WSTRZYMANO);
  });
});

describe('F07-KA3, F07-KA11 · bez Premium albo bez uprawnień do odtwarzania', () => {
  it('bez Premium: informacja nad listą, każdy ▶ nieaktywny i wskazuje na nią', async () => {
    const pozycja = await pozycjaZWersjami();
    const html = ekranE4({ pozycja, konto: KONTO_BEZ_PREMIUM });

    expect(html.indexOf(KOMUNIKAT_BRAK_PREMIUM)).toBeGreaterThan(-1);
    expect(html.indexOf(KOMUNIKAT_BRAK_PREMIUM)).toBeLessThanOrEqual(html.indexOf('<fieldset'));
    expect(html).toContain('id="informacja-odsluch"');
    for (const w of pozycja.wersje) {
      const p = przyciskOdsluchu(html, w.adres);
      expect(p).toContain('aria-disabled="true"');
      expect(p).toContain('aria-describedby="informacja-odsluch"');
    }
  });

  it('bez Premium wybór i „Zapisz” działają, a odtwarzacz nie dostaje nic', async () => {
    const pozycja = await pozycjaZWersjami();
    const html = ekranE4({ pozycja, konto: KONTO_BEZ_PREMIUM, wybrana: kluczWersji(pozycja.wersje[0]) });
    expect(przyciskZapisu(html)).not.toContain('disabled');

    expect(czyOdsluchMozliwy(KONTO_BEZ_PREMIUM)).toBe(false);
    await expect(odtworzWersje(pozycja.wersje[0].adres, { konto: KONTO_BEZ_PREMIUM }))
      .rejects.toBeInstanceOf(BladBrakuPremium);
    expect(polecenia()).toEqual([]);
  });

  it('Premium bez uprawnień do odtwarzania: prośba o ponowne logowanie z przyciskiem', async () => {
    const pozycja = await pozycjaZWersjami();
    const html = ekranE4({ pozycja, uprawnieniaOdsluchu: false });

    expect(html).toContain(KOMUNIKAT_BRAK_UPRAWNIEN_ODSLUCHU);
    expect(html).toContain('data-akcja="zaloguj-ponownie"');
    expect(html).toContain('Zaloguj ponownie');
    expect(html).not.toContain(KOMUNIKAT_BRAK_PREMIUM);
    expect(przyciskOdsluchu(html, pozycja.wersje[0].adres)).toContain('aria-disabled="true"');

    await expect(odtworzWersje(pozycja.wersje[0].adres, { konto: KONTO_PREMIUM, uprawnienia: false }))
      .rejects.toBeInstanceOf(BladBrakuUprawnien);
    expect(polecenia()).toEqual([]);
  });
});

describe('F07-KA4 · wyjście z E4 zatrzymuje odtwarzanie', () => {
  it('przejście na inny ekran zatrzymuje odsłuch (Zapisz, Anuluj, ścieżka)', async () => {
    const pozycja = await pozycjaZWersjami();
    await odtworzWersje(pozycja.wersje[1].adres, { konto: KONTO_PREMIUM });

    await narysuj(atrapaElementu(), '#niedostepne');

    expect(polecenia()).toContain('zatrzymaj');
    expect(stanOdsluchu().odtwarza).toBe(false);
  });

  it('pozostanie na E4 nie zatrzymuje odsłuchu', async () => {
    const pozycja = await pozycjaZWersjami();
    await odtworzWersje(pozycja.wersje[1].adres, { konto: KONTO_PREMIUM });

    await narysuj(atrapaElementu(), `#zamiennik/${pozycja.playlista.id}/${pozycja.numer}/e2`);

    expect(polecenia()).toEqual(['odtworz']);
  });

  it('wyjście bez odsłuchu nie wysyła żadnego polecenia', async () => {
    await narysuj(atrapaElementu(), '#niedostepne');
    expect(polecenia()).toEqual([]);
  });

  it('wylogowanie odłącza urządzenie odtwarzacza (N6)', async () => {
    const pozycja = await pozycjaZWersjami();
    await odtworzWersje(pozycja.wersje[1].adres, { konto: KONTO_PREMIUM });
    await zatrzymajOdsluch({ rozlacz: true });
    expect(polecenia()).toEqual(['odtworz', 'zatrzymaj', 'rozlacz']);
  });
});

describe('F07-KA5 · błąd odtwarzacza', () => {
  it('wiersz pokazuje komunikat, ▶ wraca, pasek znika, aplikacja nie ponawia', async () => {
    const pozycja = await pozycjaZWersjami();
    const w = pozycja.wersje[1];
    atrapaOdtwarzacza.ustawBlad('Odtwarzacz nie wystartował');

    await expect(odtworzWersje(w.adres, { konto: KONTO_PREMIUM })).rejects.toBeInstanceOf(BladOdtwarzania);

    const html = ekranE4({ pozycja, wybrana: kluczWersji(pozycja.wersje[0]) });
    expect(wiersz(html, w.adres)).toContain(KOMUNIKAT_BLEDU_ODSLUCHU);
    expect(przyciskOdsluchu(html, w.adres)).toContain('aria-label="Odsłuchaj:');
    expect(pasek(html)).toBe('');
    expect(przyciskZapisu(html)).not.toContain('disabled');
    expect(poleceniaAtrapy().filter((p) => p.polecenie === 'odtworz')).toHaveLength(1);
  });

  it('błąd zgłoszony przez SDK w trakcie gry trafia do wiersza grającej wersji', async () => {
    const pozycja = await pozycjaZWersjami();
    const w = pozycja.wersje[2];
    await odtworzWersje(w.adres, { konto: KONTO_PREMIUM });

    silnik.zglos({ typ: 'blad', przyczyna: 'playback_error' });

    expect(stanOdsluchu().odtwarza).toBe(false);
    expect(wiersz(ekranE4({ pozycja }), w.adres)).toContain(KOMUNIKAT_BLEDU_ODSLUCHU);
  });

  it('po błędzie następne ▶ przy innej wersji normalnie gra', async () => {
    const pozycja = await pozycjaZWersjami();
    atrapaOdtwarzacza.ustawBlad('Odtwarzacz nie wystartował');
    await expect(odtworzWersje(pozycja.wersje[1].adres, { konto: KONTO_PREMIUM })).rejects.toThrow();

    await odtworzWersje(pozycja.wersje[3].adres, { konto: KONTO_PREMIUM });

    expect(stanOdsluchu().adresUtworu).toBe(pozycja.wersje[3].adres);
    expect(stanOdsluchu().blad).toBeNull();
  });
});

describe('F07-KA6 · odsłuch nie zapisuje niczego (N1)', () => {
  it('odsłuch, pauza, przewijanie i ■ nie wysyłają żadnego zapisu', async () => {
    const pozycja = await pozycjaZWersjami();
    await odtworzWersje(pozycja.wersje[0].adres, { konto: KONTO_PREMIUM, dlugoscMs: 200_000 });
    await przelaczPauze();
    await przelaczPauze();
    await przewinO(SKOK_PRZEWIJANIA_MS);
    await odtworzWersje(pozycja.wersje[2].adres, { konto: KONTO_PREMIUM });
    await zatrzymajOdsluch();
    await narysuj(atrapaElementu(), '#niedostepne');

    expect(zapisyDanych()).toEqual([]);
  });
});

describe('F07-KA10 · wiersz wersji jak w prototypie v5 (P1, P2)', () => {
  it('bez linku „PLAY ON SPOTIFY” (D37f)', async () => {
    const pozycja = await pozycjaZWersjami();
    const html = ekranE4({ pozycja });
    expect(html).not.toContain('PLAY ON SPOTIFY');
    expect(html).not.toContain('open.spotify.com');
  });

  it('kolejność kolumn: ▶, tytuł z wykonawcą, album, rok, stan', async () => {
    const pozycja = await pozycjaZWersjami();
    const w = pozycja.wersje[0];
    const r = wiersz(ekranE4({ pozycja }), w.adres);
    const kolejnosc = ['przycisk-odsluch', 'wersja__tytul', 'wersja__wykonawca', 'wersja__album', 'wersja__rok', 'wersja__stan']
      .map((k) => r.indexOf(k));
    expect(kolejnosc.every((i) => i > -1)).toBe(true);
    expect([...kolejnosc].sort((a, b) => a - b)).toEqual(kolejnosc);
  });

  it('wybrana wersja ma ramkę i „✓ Wybrano”; żadna inna', async () => {
    const pozycja = await pozycjaZWersjami();
    const wybrana = kluczWersji(pozycja.wersje[2]);
    const html = ekranE4({ pozycja, wybrana });

    expect(wiersz(html, wybrana)).toContain('wersja--wybrana');
    expect(wiersz(html, wybrana)).toContain(ETYKIETA_WYBRANO);
    expect(html.match(/wersja--wybrana/g)).toHaveLength(1);
    expect(html.split(ETYKIETA_WYBRANO)).toHaveLength(2);
  });

  it('każdy wiersz jest celem kliknięcia „wybierz-wiersz”, a ▶ ma własną akcję', async () => {
    const pozycja = await pozycjaZWersjami();
    const html = ekranE4({ pozycja });
    for (const w of pozycja.wersje) {
      expect(wiersz(html, kluczWersji(w))).not.toBe('');
      expect(przyciskOdsluchu(html, w.adres)).toContain('data-akcja="odsluchaj"');
    }
  });

  it('grająca wersja, która jest też wybrana, pokazuje stan odsłuchu, a ramka zostaje', async () => {
    const pozycja = await pozycjaZWersjami();
    const w = pozycja.wersje[1];
    await odtworzWersje(w.adres, { konto: KONTO_PREMIUM });
    const r = wiersz(ekranE4({ pozycja, wybrana: kluczWersji(w) }), w.adres);
    expect(r).toContain('wersja--wybrana');
    expect(r).toContain(ETYKIETA_ODTWARZANIE);
    expect(r).not.toContain(ETYKIETA_WYBRANO);
  });
});

describe('F07 · silnik Web Playback SDK (udawany `Spotify.Player`)', () => {
  /** Udaje SDK: zapisuje opcje, słuchaczy i wywołania. */
  function udawaneSdk() {
    const zapis = { opcje: null, sluchacze: {}, wywolania: [] };
    class Player {
      constructor(opcje) { zapis.opcje = opcje; zapis.gracz = this; }
      addListener(nazwa, f) { zapis.sluchacze[nazwa] = f; }
      async connect() {
        queueMicrotask(() => zapis.sluchacze.ready?.({ device_id: 'urzadzenie-1' }));
        return true;
      }
      async pause() { zapis.wywolania.push('pause'); }
      async resume() { zapis.wywolania.push('resume'); }
      async seek(ms) { zapis.wywolania.push(['seek', ms]); }
      async getCurrentState() { return { position: 5000, duration: 180000, paused: false }; }
      disconnect() { zapis.wywolania.push('disconnect'); }
    }
    const okno = { Spotify: { Player } };
    const dokument = { querySelector: () => null, createElement: () => ({}), head: { appendChild() {} } };
    return { zapis, okno, dokument };
  }

  it('odtwarza na urządzeniu z `ready`, a token bierze z `dajToken`', async () => {
    const { zapis, okno, dokument } = udawaneSdk();
    const wyslane = [];
    const sdk = silnikSdk({
      okno,
      dokument,
      dajToken: async () => 'token-sdk',
      odtworzNaUrzadzeniu: async (id, adres) => { wyslane.push([id, adres]); },
    });

    await sdk.odtworz('spotify:track:x');

    expect(wyslane).toEqual([['urzadzenie-1', 'spotify:track:x']]);
    expect(zapis.opcje.name).toBe('Spotify tools');
    const token = await new Promise((oddaj) => zapis.opcje.getOAuthToken(oddaj));
    expect(token).toBe('token-sdk');
  });

  it('pauza, wznowienie, przewijanie i pozycja idą do SDK', async () => {
    const { zapis, okno, dokument } = udawaneSdk();
    const sdk = silnikSdk({ okno, dokument, dajToken: async () => 't', odtworzNaUrzadzeniu: async () => {} });
    await sdk.odtworz('spotify:track:x');

    await sdk.wstrzymaj();
    await sdk.wznow();
    await sdk.przewin(42_000);
    expect(await sdk.pozycja()).toEqual({ pozycjaMs: 5000, dlugoscMs: 180000, wstrzymany: false });
    sdk.rozlacz();

    expect(zapis.wywolania).toEqual(['pause', 'resume', ['seek', 42_000], 'disconnect']);
  });

  it('`player_state_changed` z SDK przechodzi do stanu odsłuchu', async () => {
    const { zapis, okno, dokument } = udawaneSdk();
    ustawSilnikOdsluchu(null);
    ustawFabrykeSilnika(() => silnikSdk({ okno, dokument, dajToken: async () => 't', odtworzNaUrzadzeniu: async () => {} }));

    await odtworzWersje('spotify:track:x', { konto: KONTO_PREMIUM, dlugoscMs: 180_000 });
    zapis.sluchacze.player_state_changed({ position: 30_000, duration: 180_000, paused: false });

    expect(stanOdsluchu().wystartowal).toBe(true);
    expect(stanOdsluchu().pozycjaMs).toBe(30_000);
  });

  it('błąd konta z SDK kończy się błędem odtwarzania, nie zawieszeniem', async () => {
    const { okno, dokument } = udawaneSdk();
    okno.Spotify.Player.prototype.connect = async function connect() {
      queueMicrotask(() => this.__sl.account_error?.());
      return true;
    };
    const oryginalny = okno.Spotify.Player.prototype.addListener;
    okno.Spotify.Player.prototype.addListener = function addListener(n, f) {
      this.__sl = this.__sl ?? {};
      this.__sl[n] = f;
      oryginalny.call(this, n, f);
    };
    const sdk = silnikSdk({ okno, dokument, dajToken: async () => 't', odtworzNaUrzadzeniu: async () => {} });

    await expect(sdk.odtworz('spotify:track:x')).rejects.toThrow('account_error');
  });

  it('komunikat SDK („Invalid token scopes”) trafia do przyczyny błędu (diagnostyka D39f)', async () => {
    const { okno, dokument } = udawaneSdk();
    okno.Spotify.Player.prototype.connect = async function connect() {
      queueMicrotask(() => this.__sl.authentication_error?.({ message: 'Invalid token scopes.' }));
      return true;
    };
    const oryginalny = okno.Spotify.Player.prototype.addListener;
    okno.Spotify.Player.prototype.addListener = function addListener(n, f) {
      this.__sl = this.__sl ?? {};
      this.__sl[n] = f;
      oryginalny.call(this, n, f);
    };
    const sdk = silnikSdk({ okno, dokument, dajToken: async () => 'token-tajny', odtworzNaUrzadzeniu: async () => {} });

    let powod = null;
    try { await sdk.odtworz('spotify:track:x'); } catch (e) { powod = e; }

    expect(opisPrzyczyny(powod)).toContain('authentication_error: Invalid token scopes.');
    expect(opisPrzyczyny(powod)).not.toContain('token-tajny');
  });

  it('404 zaraz po `ready` (urządzenie jeszcze niewidoczne) jest ponawiane, inny błąd nie', async () => {
    const { okno, dokument } = udawaneSdk();
    let proby = 0;
    const sdk = silnikSdk({
      okno,
      dokument,
      dajToken: async () => 't',
      odtworzNaUrzadzeniu: async () => {
        proby += 1;
        if (proby === 1) throw Object.assign(new Error('nie ma urządzenia'), { status: 404 });
      },
    });
    await sdk.odtworz('spotify:track:x');
    expect(proby).toBe(2);

    let proby403 = 0;
    const sdk403 = silnikSdk({
      okno,
      dokument,
      dajToken: async () => 't',
      odtworzNaUrzadzeniu: async () => {
        proby403 += 1;
        throw Object.assign(new Error('zabronione'), { status: 403 });
      },
    });
    await expect(sdk403.odtworz('spotify:track:x')).rejects.toThrow('zabronione');
    expect(proby403).toBe(1);
  });

  it('opis przyczyny podaje kod odpowiedzi, bez treści zapytania', () => {
    expect(opisPrzyczyny(Object.assign(new Error('Nie udało się zapisać zmiany w Spotify.'), { name: 'BladZapisu', status: 403 })))
      .toBe('BladZapisu · Nie udało się zapisać zmiany w Spotify. · kod 403');
  });

  it('skrypt SDK stoi na domenie dopuszczonej przez N3', () => {
    expect(DOMENY_SPOTIFY).toContain(new URL(ADRES_SKRYPTU_SDK).hostname);
  });
});

describe('F07 · przypadki brzegowe', () => {
  it('szybkie kliknięcia ▶ przy różnych wersjach: na ekranie zostaje ostatnia', async () => {
    const pozycja = await pozycjaZWersjami();
    const [w1, w2, w3] = pozycja.wersje;
    await Promise.all([
      odtworzWersje(w1.adres, { konto: KONTO_PREMIUM }),
      odtworzWersje(w2.adres, { konto: KONTO_PREMIUM }),
      odtworzWersje(w3.adres, { konto: KONTO_PREMIUM }),
    ]);
    expect(stanOdsluchu().adresUtworu).toBe(w3.adres);
    expect(ekranE4({ pozycja }).split(ETYKIETA_ODTWARZANIE)).toHaveLength(2);
  });

  it('bez adresu utworu nic nie leci do odtwarzacza', async () => {
    await odtworzWersje(null, { konto: KONTO_PREMIUM });
    expect(polecenia()).toEqual([]);
  });
});

/**
 * Pełna ścieżka przez `src/main.js`: logowanie na atrapie, wejście na E4
 * adresem i klikanie tak, jak robi to obsługa kliknięcia. Bez tego bloku
 * testy wyżej sprawdzałyby HTML zbudowany z własnego stanu, a nie połączenie
 * `main.js` z widokiem (wzorzec znaleziska Z10 z F06).
 */
describe('F07 · ekran rysowany przez aplikację', () => {
  const ADRES_POWROTU = 'http://127.0.0.1:5173/';
  let element;

  async function zaloguj() {
    await przygotujLogowanie();
    const powrot = new URL(ADRES_POWROTU);
    powrot.searchParams.set('code', 'atrapa-kod');
    powrot.searchParams.set('state', stanLogowania() ?? '');
    await odbierzPowrot(powrot.toString());
  }

  beforeEach(async () => {
    ustawSrodowisko(srodowiskoPamieci({ adres: ADRES_POWROTU }));
    ustawKonfiguracje({ idKlienta: 'identyfikator-testowy', adresPowrotu: ADRES_POWROTU });
    globalThis.window = { location: { hash: '' } };
    element = atrapaElementu();
    await zaloguj();
  });

  afterEach(() => {
    wyloguj();
    ustawSrodowisko(null);
    ustawKonfiguracje(null);
    delete globalThis.window;
  });

  async function wejdzNaE4() {
    await narysuj(element, '#playlisty');
    const pozycja = await pozycjaZWersjami();
    const trasa = `#zamiennik/${pozycja.playlista.id}/${pozycja.numer}/e2`;
    globalThis.window.location.hash = trasa;
    await narysuj(element, trasa);
    const adresy = [...element.innerHTML.matchAll(/data-akcja="odsluchaj" data-wersja="([^"]+)"/g)].map((t) => t[1]);
    return { pozycja, adresy };
  }

  it('▶ przy wersji 2 daje „Odtwarzanie…” w wierszu i pasek na ekranie aplikacji', async () => {
    const { adresy } = await wejdzNaE4();
    expect(adresy.length).toBeGreaterThan(3);

    await odsluchajWersje(element, adresy[1]);

    expect(wiersz(element.innerHTML, adresy[1])).toContain(ETYKIETA_ODTWARZANIE);
    expect(pasek(element.innerHTML)).not.toBe('');
    expect(poleceniaAtrapy()).toEqual([{ polecenie: 'odtworz', adresUtworu: adresy[1] }]);
  });

  it('pauza i ■ z paska przechodzą przez aplikację', async () => {
    const { adresy } = await wejdzNaE4();
    await odsluchajWersje(element, adresy[1]);

    await sterujOdsluchem(element, 'przelacz-pauze');
    expect(wiersz(element.innerHTML, adresy[1])).toContain(ETYKIETA_WSTRZYMANO);

    await sterujOdsluchem(element, 'zamknij-odtwarzacz');
    expect(pasek(element.innerHTML)).toBe('');
    expect(polecenia()).toEqual(['odtworz', 'wstrzymaj', 'zatrzymaj']);
  });

  it('wybór innej wersji przenosi zieloną ramkę i nie przerywa odsłuchu (P2)', async () => {
    const { adresy } = await wejdzNaE4();
    await odsluchajWersje(element, adresy[0]);

    wybierzWersje(element, adresy[1]);
    expect(wiersz(element.innerHTML, adresy[1])).toContain('wersja--wybrana');

    wybierzWersje(element, adresy[3]);
    expect(wiersz(element.innerHTML, adresy[3])).toContain('wersja--wybrana');
    expect(wiersz(element.innerHTML, adresy[1])).not.toContain('wersja--wybrana');
    expect(element.innerHTML.match(/wersja--wybrana/g)).toHaveLength(1);

    expect(stanOdsluchu().adresUtworu).toBe(adresy[0]);
    expect(polecenia()).toEqual(['odtworz']);
  });

  /** Kliknięcie tak, jak robi to przeglądarka: element z `data-akcja`. */
  const klik = (akcja, wersja) => kliknieto(element, { dataset: { akcja, wersja } });

  it('kliknięcie w wiersz wybiera wersję; kliknięcie w inny przenosi ramkę (P2)', async () => {
    const { adresy } = await wejdzNaE4();

    await klik('wybierz-wiersz', adresy[2]);
    expect(wiersz(element.innerHTML, adresy[2])).toContain('wersja--wybrana');
    expect(wiersz(element.innerHTML, adresy[2])).toContain(ETYKIETA_WYBRANO);

    await klik('wybierz-wiersz', adresy[4]);
    expect(wiersz(element.innerHTML, adresy[4])).toContain('wersja--wybrana');
    expect(element.innerHTML.match(/wersja--wybrana/g)).toHaveLength(1);
    expect(przyciskZapisu(element.innerHTML)).not.toContain('disabled');
  });

  it('kliknięcie ▶ w wierszu odtwarza, ale nie wybiera wersji (karta F07 punkt 4)', async () => {
    const { adresy } = await wejdzNaE4();
    await klik('wybierz-wiersz', adresy[0]);

    await klik('odsluchaj', adresy[3]);

    expect(wiersz(element.innerHTML, adresy[0])).toContain('wersja--wybrana');
    expect(wiersz(element.innerHTML, adresy[3])).not.toContain('wersja--wybrana');
    expect(wiersz(element.innerHTML, adresy[3])).toContain(ETYKIETA_ODTWARZANIE);
  });

  it('przyciski paska działają przez obsługę kliknięcia', async () => {
    const { adresy } = await wejdzNaE4();
    await klik('odsluchaj', adresy[1]);
    await klik('przewin-naprzod');
    await klik('przelacz-pauze');
    await klik('zamknij-odtwarzacz');
    expect(polecenia()).toEqual(['odtworz', 'przewin', 'wstrzymaj', 'zatrzymaj']);
    expect(pasek(element.innerHTML)).toBe('');
  });

  it('„Wyloguj” w trakcie odsłuchu zatrzymuje go i odłącza urządzenie (N6)', async () => {
    const { adresy } = await wejdzNaE4();
    await klik('odsluchaj', adresy[1]);

    await klik('wyloguj');

    expect(polecenia()).toEqual(['odtworz', 'zatrzymaj', 'rozlacz']);
    expect(stanOdsluchu().odtwarza).toBe(false);
  });

  it('sesja bez `streaming`: ekran aplikacji prosi o ponowne logowanie, ▶ nic nie wysyła', async () => {
    wyloguj();
    atrapa.uprawnienia = 'playlist-read-private playlist-read-collaborative playlist-modify-private '
      + 'playlist-modify-public user-read-private';
    await zaloguj();

    const { adresy } = await wejdzNaE4();

    expect(element.innerHTML).toContain(KOMUNIKAT_BRAK_UPRAWNIEN_ODSLUCHU);
    await odsluchajWersje(element, adresy[0]);
    expect(polecenia()).toEqual([]);
  });

  it('konto bez Premium: informacja i nieaktywne ▶ na ekranie aplikacji', async () => {
    wyloguj();
    atrapa.uzytkownik = 'uzytkownik-b';
    await zaloguj();

    const { adresy } = await wejdzNaE4();

    expect(element.innerHTML).toContain(KOMUNIKAT_BRAK_PREMIUM);
    for (const a of adresy) expect(przyciskOdsluchu(element.innerHTML, a)).toContain('aria-disabled="true"');
    await odsluchajWersje(element, adresy[0]);
    expect(polecenia()).toEqual([]);
  });

  it('cała wizyta z odsłuchem nie wysyła zapisu (N1)', async () => {
    const { adresy } = await wejdzNaE4();
    await odsluchajWersje(element, adresy[0]);
    await sterujOdsluchem(element, 'przewin-naprzod');
    await sterujOdsluchem(element, 'zamknij-odtwarzacz');
    await narysuj(element, '#niedostepne');
    expect(zapisyDanych()).toEqual([]);
  });
});
