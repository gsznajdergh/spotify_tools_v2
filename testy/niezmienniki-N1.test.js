/**
 * Niezmiennik N1 (AGENTS.md, specyfikacja sekcja 7):
 * „aplikacja nie zmienia żadnej playlisty bez kliknięcia «Zapisz» przez
 * użytkownika na E4”.
 *
 * Plik założony w karcie F06, bo dopiero ona buduje zapis — przedtem nie było
 * czego sprawdzać (docs/plan.md, sekcja 6, ustalenie z sesji F00). Od tej
 * chwili zostaje bez zmian w kolejnych kartach.
 *
 * Sprawdzamy to po stronie atrapy, która zapisuje KAŻDĄ operację zmieniającą
 * dane (`atrapa.zapisy`: POST, PUT, DELETE). Pusta lista po przejściu całej
 * ścieżki to dowód, że bez „Zapisz” nic się nie stało.
 *
 * Zapis w Polubionych utworach ma własny niezmiennik N2a i dojdzie w karcie F09.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { wlaczAtrape } from '../src/atrapa/fetch.js';
import { daneStartowe } from '../src/atrapa/dane-startowe.js';
import { ustawToken, zapomnijToken } from '../src/spotify/zapytania.js';
import { wczytajWszystko } from '../src/spotify/playlisty.js';
import { szukajZamiennikow } from '../src/spotify/szukanie.js';
import { zapiszZamiane } from '../src/spotify/zamiana.js';
import { widokE1 } from '../src/widoki/e1.js';
import { widokE2 } from '../src/widoki/e2.js';
import { widokE3 } from '../src/widoki/e3.js';
import { kluczWersji, widokE4 } from '../src/widoki/e4.js';

const TOKEN = 'atrapa-token-dostepu';
const KONTO = { kraj: 'PL' };

let atrapa;
let dane;

beforeEach(() => {
  dane = daneStartowe();
  atrapa = wlaczAtrape({ uzytkownik: 'uzytkownik-a', dane });
  ustawToken(TOKEN);
});

afterEach(() => {
  atrapa?.wylacz?.();
  zapomnijToken();
});

async function wczytane() {
  const wynik = await wczytajWszystko({ odczekaj: async () => {} });
  return wynik.playlisty;
}

describe('N1 · żadnej zmiany playlisty bez „Zapisz” na E4', () => {
  it('przejście E1 → E2 → E3 → E4 z wyborem wersji nie wywołuje zapisu', async () => {
    const playlisty = await wczytane();
    const poranek = playlisty.find((p) => p.nazwa === 'Poranek');
    const niedostepna = poranek.pozycje.find((p) => p.utwor?.dostepny === false);
    const utwor = niedostepna.utwor;

    const { wersje, tryb } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj: async () => {} });
    const wybrana = kluczWersji(wersje[0]);

    // Wszystkie cztery ekrany, w kolejności głównej ścieżki.
    widokE1({ playlisty, licznik: 1 });
    widokE2({ playlista: poranek });
    widokE3({ playlisty });
    widokE4({ playlista: poranek, numer: niedostepna.numer, utwor, wersje, tryb, wybrana });

    expect(atrapa.zapisy).toEqual([]);
  });

  it('wczytanie wszystkiego i wyszukanie wersji to wyłącznie odczyty', async () => {
    const playlisty = await wczytane();
    const utwor = playlisty
      .flatMap((p) => p.pozycje)
      .find((p) => p.utwor?.dostepny === false).utwor;
    await szukajZamiennikow({ utwor, konto: KONTO, odczekaj: async () => {} });

    expect(atrapa.zapytania.length).toBeGreaterThan(0);
    expect(atrapa.zapytania.every((z) => z.metoda === 'GET')).toBe(true);
    expect(atrapa.zapisy).toEqual([]);
  });

  it('samo narysowanie E4 z zaznaczoną wersją niczego nie zapisuje', async () => {
    const playlisty = await wczytane();
    const poranek = playlisty.find((p) => p.nazwa === 'Poranek');
    const niedostepna = poranek.pozycje.find((p) => p.utwor?.dostepny === false);
    const { wersje } = await szukajZamiennikow({
      utwor: niedostepna.utwor, konto: KONTO, odczekaj: async () => {},
    });

    const html = widokE4({
      playlista: poranek,
      numer: niedostepna.numer,
      utwor: niedostepna.utwor,
      wersje,
      wybrana: kluczWersji(wersje[0]),
    });

    // Zapis jest osobnym działaniem użytkownika: przycisk go tylko zgłasza.
    expect(html).toContain('data-akcja="zapisz-zamiane"');
    expect(atrapa.zapisy).toEqual([]);
  });

  it('dopiero zapis zmienia playlistę — i tylko on', async () => {
    const playlisty = await wczytane();
    const poranek = playlisty.find((p) => p.nazwa === 'Poranek');
    const niedostepna = poranek.pozycje.find((p) => p.utwor?.dostepny === false);
    const { wersje } = await szukajZamiennikow({
      utwor: niedostepna.utwor, konto: KONTO, odczekaj: async () => {},
    });

    expect(atrapa.zapisy).toEqual([]);

    await zapiszZamiane({
      playlista: poranek,
      utwor: niedostepna.utwor,
      adresWybranej: kluczWersji(wersje[0]),
      odczekaj: async () => {},
    });

    expect(atrapa.zapisy.map((z) => z.metoda)).toEqual(['POST', 'DELETE']);
  });
});
