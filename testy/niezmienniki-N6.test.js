/**
 * Niezmiennik N6 (AGENTS.md, specyfikacja sekcja 7):
 * „po wylogowaniu w przeglądarce nie zostaje token ani dane konta;
 * następna osoba na tym samym komputerze nie widzi niczego z poprzedniego konta”.
 *
 * Plik zakłada karta F01 i od tej chwili zostaje bez zmian (docs/plan.md,
 * sekcja 6). Sprawdza wprost kryterium F01-KA6.
 *
 * Liczby playlist biorą się z danych startowych atrapy, nie z wpisanej
 * wartości (docs/plan.md, sekcja 6 i P9).
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { wlaczAtrape } from '../src/atrapa/fetch.js';
import { daneStartowe } from '../src/atrapa/dane-startowe.js';
import { mamToken, zapomnijToken } from '../src/spotify/zapytania.js';
import {
  czyZalogowany,
  daneWPamieciKarty,
  kontoWSesji,
  odbierzPowrot,
  przygotujLogowanie,
  srodowiskoPamieci,
  stanLogowania,
  ustawKonfiguracje,
  ustawSrodowisko,
  wyloguj,
} from '../src/spotify/logowanie.js';
import { wczytajPlaylistyDoSzkieletu } from '../src/main.js';
import { widokE1 } from '../src/widoki/e1.js';

const ADRES_POWROTU = 'http://127.0.0.1:5173/';
const DANE = daneStartowe();
const PLAYLISTY_A = DANE.biblioteka['uzytkownik-a'];
const PLAYLISTY_B = DANE.biblioteka['uzytkownik-b'];
const NAZWY_PLAYLIST_A = PLAYLISTY_A
  .map((id) => DANE.playlisty.find((p) => p.id === id)?.name)
  .filter(Boolean);

let atrapa;
let srodowisko;

async function zaloguj() {
  await przygotujLogowanie();
  const powrot = new URL(ADRES_POWROTU);
  powrot.searchParams.set('code', 'atrapa-kod');
  powrot.searchParams.set('state', stanLogowania() ?? '');
  return odbierzPowrot(powrot.toString());
}

describe('N6 · po wylogowaniu w przeglądarce nie zostaje token ani dane konta', () => {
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

  it('F01-KA6 · po Użytkowniku A Użytkownik B widzi tylko swoje playlisty i swoją nazwę', async () => {
    // --- Użytkownik A ---
    expect((await zaloguj()).wynik).toBe('zalogowano');
    const a = await wczytajPlaylistyDoSzkieletu();
    expect(a.konto.nazwa).toBe('Użytkownik A');
    expect(a.playlisty).toHaveLength(PLAYLISTY_A.length);

    // --- Wylogowanie ---
    wyloguj();
    const pamiec = daneWPamieciKarty();
    expect(pamiec).toEqual({});
    expect(JSON.stringify(pamiec)).not.toContain('uzytkownik-a');
    expect(JSON.stringify(pamiec)).not.toContain('Użytkownik A');
    expect(czyZalogowany()).toBe(false);
    expect(mamToken()).toBe(false);
    expect(kontoWSesji()).toBeNull();

    // --- Użytkownik B na tym samym komputerze ---
    atrapa.uzytkownik = 'uzytkownik-b';
    expect((await zaloguj()).wynik).toBe('zalogowano');
    const b = await wczytajPlaylistyDoSzkieletu();

    expect(b.konto.nazwa).toBe('Użytkownik B');
    expect(b.playlisty).toHaveLength(PLAYLISTY_B.length);

    const html = widokE1({ playlisty: b.playlisty, konto: b.konto });
    expect(html).toContain('Użytkownik B');
    expect(html).not.toContain('Użytkownik A');
    for (const nazwa of NAZWY_PLAYLIST_A) {
      expect(html).not.toContain(nazwa);
    }
  });

  it('token i dane konta nie zostają w pamięci karty po samym wylogowaniu', async () => {
    await zaloguj();
    const przedWylogowaniem = daneWPamieciKarty();
    expect(Object.keys(przedWylogowaniem).length).toBeGreaterThan(0);

    wyloguj();

    expect(daneWPamieciKarty()).toEqual({});
    // Nic nie zostaje też w adresie strony (N3, F01-KA3).
    expect(srodowisko.adres()).not.toContain('code=');
    expect(srodowisko.adres()).not.toContain('atrapa-token');
  });

  it('aplikacja nigdy nie zapisuje danych konta poza pamięcią tej karty', async () => {
    await zaloguj();
    await wczytajPlaylistyDoSzkieletu();

    // W pamięci karty są wyłącznie klucze aplikacji z tokenami — żadnych
    // nazw, krajów ani identyfikatorów konta (A10, specyfikacja sekcja 6).
    const pamiec = JSON.stringify(daneWPamieciKarty());
    expect(pamiec).not.toContain('Użytkownik A');
    expect(pamiec).not.toContain('uzytkownik-a');
    expect(pamiec).not.toContain('"PL"');
    expect(pamiec).not.toContain('premium');
  });
});
