/**
 * Karta F08 — publikacja i dostęp dla kilku osób.
 *
 * Automatycznie sprawdzamy dwa kryteria oznaczone w karcie jako [test]:
 * - F08-KA3: konto spoza listy dostępu w panelu Spotify dostaje na E0
 *   zrozumiały komunikat zamiast błędu technicznego;
 * - F08-KA4: na E0 widać informację o danych.
 * Pozostałe kryteria (KA1, KA2, KA5, KA6) są ręczne — opisuje je README.
 *
 * Konto spoza listy symulujemy scenariuszem atrapy `odmowa-dostepu`: Spotify
 * wydaje takiemu kontu token, ale `GET /me` odpowiada 403 (docs/plan.md 2.12,
 * D45f). Testy nie łączą się z prawdziwym Spotify (N3).
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { wlaczAtrape } from '../src/atrapa/fetch.js';
import { daneStartowe } from '../src/atrapa/dane-startowe.js';
import {
  BladDostepu,
  BladKontaSpozaListy,
  mamToken,
  zapomnijToken,
} from '../src/spotify/zapytania.js';
import {
  czyZalogowany,
  daneWPamieciKarty,
  kontoWSesji,
  odbierzPowrot,
  pobierzKonto,
  przygotujLogowanie,
  srodowiskoPamieci,
  stanLogowania,
  ustawKonfiguracje,
  ustawSrodowisko,
  wyloguj,
} from '../src/spotify/logowanie.js';
import { narysuj, pokazPlaylisty, zapomnijStanE1, zapomnijStanE4 } from '../src/main.js';
import { INFORMACJA_O_DANYCH, widokE0 } from '../src/widoki/e0.js';
import { KOMUNIKATY_LOGOWANIA } from '../src/widoki/sesja.js';

const ADRES_POWROTU = 'http://127.0.0.1:5173/';
const KOMUNIKAT_KA3 = 'Twoje konto nie ma jeszcze dostępu do aplikacji. Poproś właściciela o dodanie.';
const DANE = daneStartowe();
const NAZWY_PLAYLIST_A = DANE.biblioteka['uzytkownik-a']
  .map((id) => DANE.playlisty.find((p) => p.id === id)?.name)
  .filter(Boolean);

let atrapa;

function atrapaElementu() {
  return { innerHTML: '', querySelector: () => null, insertAdjacentHTML() {} };
}

async function zaloguj() {
  await przygotujLogowanie();
  const powrot = new URL(ADRES_POWROTU);
  powrot.searchParams.set('code', 'atrapa-kod');
  powrot.searchParams.set('state', stanLogowania() ?? '');
  return odbierzPowrot(powrot.toString());
}

/** Tekst ekranu bez znaczników i podwójnych spacji — do porównań zdań. */
function tekstEkranu(html) {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
}

beforeEach(() => {
  atrapa = wlaczAtrape({ uzytkownik: 'uzytkownik-a', dane: daneStartowe() });
  ustawSrodowisko(srodowiskoPamieci({ adres: ADRES_POWROTU }));
  ustawKonfiguracje({ idKlienta: 'identyfikator-testowy', adresPowrotu: ADRES_POWROTU });
  globalThis.window = { location: { hash: '' } };
});

afterEach(() => {
  wyloguj();
  zapomnijStanE1();
  zapomnijStanE4();
  ustawSrodowisko(null);
  ustawKonfiguracje(null);
  atrapa.wylacz();
  zapomnijToken();
  delete globalThis.window;
});

// ---------------------------------------------------------------------------

describe('F08-KA4 · na E0 widać informację o danych', () => {
  it('tekst informacji jest przepisany z karty co do znaku', () => {
    expect(INFORMACJA_O_DANYCH).toBe(
      'Aplikacja odczytuje Twoje playlisty w Spotify i niczego nie przechowuje. '
      + 'Zmienia playlistę tylko wtedy, gdy klikniesz „Zapisz”.',
    );
  });

  it('E0 pokazuje informację — w zwykłym wydaniu i w trybie atrapy', () => {
    expect(tekstEkranu(widokE0())).toContain(INFORMACJA_O_DANYCH);
    expect(tekstEkranu(widokE0({ atrapa: true }))).toContain(INFORMACJA_O_DANYCH);
  });

  it('informacja zostaje na E0 także wtedy, gdy nad przyciskiem stoi komunikat o błędzie', () => {
    const html = widokE0({ blad: KOMUNIKATY_LOGOWANIA['brak-dostepu'] });
    expect(tekstEkranu(html)).toContain(INFORMACJA_O_DANYCH);
  });

  it('informacja stoi pod przyciskiem logowania (design.md, sekcja 13)', () => {
    const html = widokE0();
    expect(html.indexOf('data-akcja="zaloguj"')).toBeGreaterThan(-1);
    expect(html.indexOf('data-element="informacja-o-danych"'))
      .toBeGreaterThan(html.indexOf('data-akcja="zaloguj"'));
  });
});

describe('F08-KA3 · konto spoza listy dostępu dostaje zrozumiały komunikat na E0', () => {
  it('komunikat jest przepisany z karty co do znaku', () => {
    expect(KOMUNIKATY_LOGOWANIA['brak-dostepu']).toBe(KOMUNIKAT_KA3);
    expect(new BladKontaSpozaListy().message).toBe(KOMUNIKAT_KA3);
  });

  it('403 na GET /me to błąd konta spoza listy — nadal błąd dostępu dla reszty kodu', async () => {
    expect((await zaloguj()).wynik).toBe('zalogowano');
    atrapa.scenariusz('odmowa-dostepu', { razy: 1 });

    let blad = null;
    try {
      await pobierzKonto();
    } catch (powod) {
      blad = powod;
    }
    expect(blad).toBeInstanceOf(BladKontaSpozaListy);
    expect(blad).toBeInstanceOf(BladDostepu);
  });

  it('po zalogowaniu E1 nie rysuje błędu technicznego, tylko wraca na E0 z komunikatem', async () => {
    expect((await zaloguj()).wynik).toBe('zalogowano');
    atrapa.scenariusz('odmowa-dostepu', { razy: 1 });
    const element = atrapaElementu();

    await pokazPlaylisty(element, { odczekaj: async () => {} });

    const tekst = tekstEkranu(element.innerHTML);
    expect(tekst).toContain(KOMUNIKAT_KA3);
    expect(element.innerHTML).toContain('data-akcja="zaloguj"');
    expect(element.innerHTML).toContain('role="alert"');
    expect(globalThis.window.location.hash).toBe('#logowanie');
    // Zamiast „Spróbuj ponownie” — dostęp nadaje właściciel w panelu Spotify.
    expect(element.innerHTML).not.toContain('data-akcja="ponow"');
    expect(element.innerHTML).not.toContain('data-akcja="odswiez"');
  });

  it('komunikat nie zawiera szczegółów technicznych ani treści odpowiedzi Spotify', async () => {
    await zaloguj();
    atrapa.scenariusz('odmowa-dostepu', { razy: 1 });
    const element = atrapaElementu();

    await pokazPlaylisty(element, { odczekaj: async () => {} });

    expect(element.innerHTML).not.toContain('403');
    expect(element.innerHTML).not.toContain('Developer Dashboard');
    expect(element.innerHTML).not.toContain('Spotify odmówiło dostępu');
  });

  it('po odmowie w karcie przeglądarki nie zostaje token ani dane konta (N6)', async () => {
    await zaloguj();
    expect(mamToken()).toBe(true);
    atrapa.scenariusz('odmowa-dostepu', { razy: 1 });

    await pokazPlaylisty(atrapaElementu(), { odczekaj: async () => {} });

    expect(czyZalogowany()).toBe(false);
    expect(mamToken()).toBe(false);
    expect(kontoWSesji()).toBeNull();
    expect(daneWPamieciKarty()).toEqual({});
  });

  it('po odmowie aplikacja nie pyta Spotify o nic więcej', async () => {
    await zaloguj();
    atrapa.scenariusz('odmowa-dostepu', { razy: 1 });
    const przed = atrapa.zapytania.length;

    await pokazPlaylisty(atrapaElementu(), { odczekaj: async () => {} });

    const nowe = atrapa.zapytania.slice(przed);
    expect(nowe.map((z) => z.sciezka)).toEqual(['/v1/me']);
  });

  it('wejście prosto z adresu (#niedostepne) też kończy się na E0, nie na pustym E3', async () => {
    await zaloguj();
    atrapa.scenariusz('odmowa-dostepu', { razy: 1 });
    const element = atrapaElementu();

    await narysuj(element, '#niedostepne');

    expect(tekstEkranu(element.innerHTML)).toContain(KOMUNIKAT_KA3);
    expect(element.innerHTML).toContain('data-akcja="zaloguj"');
    expect(element.innerHTML).not.toContain('Utwory niedostępne');
  });

  it('odmowa odczytu jednej playlisty NIE wylogowuje — to nie brak dostępu konta (F02)', async () => {
    await zaloguj();
    atrapa.scenariusz('odmowa-uprawnien', { playlista: 'pl-poranek' });
    const element = atrapaElementu();

    await pokazPlaylisty(element, { odczekaj: async () => {} });

    expect(czyZalogowany()).toBe(true);
    expect(element.innerHTML).not.toContain(KOMUNIKAT_KA3);
    const inna = NAZWY_PLAYLIST_A.find((nazwa) => nazwa !== 'Poranek');
    expect(element.innerHTML).toContain(inna);
  });

  it('konto z listy dostępu loguje się bez komunikatu o braku dostępu (F08-KA6, część testowalna)', async () => {
    await zaloguj();
    const element = atrapaElementu();

    await pokazPlaylisty(element, { odczekaj: async () => {} });

    expect(czyZalogowany()).toBe(true);
    expect(element.innerHTML).not.toContain(KOMUNIKAT_KA3);
    expect(element.innerHTML).toContain(NAZWY_PLAYLIST_A[0]);
  });
});

describe('F08-KA5 · w kodzie strony nie ma sekretu aplikacji Spotify (część testowalna)', () => {
  // Sprawdzenie opublikowanej strony robi właściciel ręcznie (README). Tu
  // pilnujemy źródła: nic, co trafia do przeglądarki, nie odwołuje się do
  // sekretu aplikacji. PKCE go nie potrzebuje (specyfikacja sekcja 7).
  function plikiZrodla(katalog) {
    return readdirSync(katalog).flatMap((nazwa) => {
      const sciezka = join(katalog, nazwa);
      return statSync(sciezka).isDirectory() ? plikiZrodla(sciezka) : [sciezka];
    });
  }

  it('src/, index.html i .env.example nie znają sekretu aplikacji', () => {
    const pliki = [...plikiZrodla('src'), 'index.html', '.env.example'];
    for (const plik of pliki) {
      const tresc = readFileSync(plik, 'utf8');
      expect(tresc).not.toMatch(/client_secret|CLIENT_SECRET/);
    }
  });
});
