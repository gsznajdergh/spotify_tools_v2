/**
 * Niezmiennik N2, wyjątek dla Polubionych utworów (AGENTS.md, specyfikacja
 * sekcja 7, A17):
 * „wybrany utwór pojawia się na górze, bo Spotify układa je według daty
 * polubienia; niedostępny znika, pozostałe utwory i ich kolejność bez zmian”.
 *
 * Osobny plik, a nie dopisek do `niezmienniki-N2.test.js`: tamten plik założyła
 * karta F06 i zostaje bez zmian (docs/plan.md, sekcja 6). Tamten sprawdza
 * playlisty, bo tylko one mają numery pozycji; ten sprawdza bibliotekę, gdzie
 * numer jest miejscem na liście, a nie adresem pozycji.
 *
 * Dlaczego to wyjątek, a nie błąd: Faza A sprawdziła, że daty polubienia nie da
 * się ustawić — `added_at` wpisuje Spotify (docs/plan.md 2.11, A17 rozstrzygnięte
 * na NIE). Nowa wersja nie ma więc jak trafić na miejsce starej.
 *
 * Sposób sprawdzenia jak w specyfikacji: porównanie listy przed i po zamianie,
 * czytanej z atrapy tą samą drogą, co aplikacja.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { wlaczAtrape } from '../src/atrapa/fetch.js';
import { daneStartowe } from '../src/atrapa/dane-startowe.js';
import { ustawToken, zapomnijToken } from '../src/spotify/zapytania.js';
import { szukajZamiennikow } from '../src/spotify/szukanie.js';
import {
  nanieszZamianeWPolubionych,
  wczytajPolubione,
  zapiszZamianeWPolubionych,
} from '../src/spotify/biblioteka.js';
import { wczytajNaE1 } from '../src/main.js';
import { kluczWersji } from '../src/widoki/e4.js';

const TOKEN = 'atrapa-token-dostepu';
const KONTO = { kraj: 'PL' };
const BEZ_ZWLOKI = async () => {};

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

/** Stan Polubionych po stronie Spotify: adresy w kolejności. */
async function adresyWSpotify() {
  const swieze = await wczytajPolubione({ konto: KONTO, odczekaj: BEZ_ZWLOKI });
  return swieze.pozycje.map((p) => p.utwor?.adres ?? null);
}

/**
 * Jedna zamiana w Polubionych, tak jak robi ją E4, na utworze stojącym na
 * podanym miejscu listy. Wybieramy wersję, której jeszcze w Polubionych nie ma
 * — przypadek A19 (wersja już polubiona) ma własne kryterium, F09-KA5.
 */
async function zamien(numer) {
  const { polubione } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });
  const utwor = polubione.pozycje.find((p) => p.numer === numer).utwor;
  const { wersje } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj: BEZ_ZWLOKI });
  const przed = await adresyWSpotify();
  const wersja = wersje.find((w) => !przed.includes(w.adres));

  const wynik = await zapiszZamianeWPolubionych({
    utwor, adresWybranej: kluczWersji(wersja), odczekaj: BEZ_ZWLOKI,
  });
  nanieszZamianeWPolubionych({ polubione, utwor, nowyUtwor: wersja, juzBylo: wynik.juzBylo });

  return { polubione, utwor, wersja, przed, po: await adresyWSpotify() };
}

/** Numery, na których dane startowe mają niedostępne utwory w Polubionych. */
function numeryNiedostepnych() {
  return (dane.polubione['uzytkownik-a'] ?? [])
    .map((pozycja, nr) => (pozycja.track?.is_playable === false ? nr + 1 : null))
    .filter((nr) => nr !== null);
}

describe('N2 (wyjątek A17) · w Polubionych nowa wersja staje na górze listy', () => {
  it('wybrana wersja jest na pozycji 1, niedostępnej nie ma', async () => {
    const numery = numeryNiedostepnych();
    expect(numery.length).toBeGreaterThan(0);

    const { utwor, wersja, po } = await zamien(numery[0]);

    expect(po[0]).toBe(wersja.adres);
    expect(po).not.toContain(utwor.adres);
  });

  it('liczba utworów w Polubionych się nie zmienia', async () => {
    const { przed, po } = await zamien(numeryNiedostepnych()[0]);
    expect(po).toHaveLength(przed.length);
  });

  it('kolejność pozostałych utworów zostaje taka sama', async () => {
    const { utwor, wersja, przed, po } = await zamien(numeryNiedostepnych()[0]);

    const pozostalePrzed = przed.filter((adres) => adres !== utwor.adres);
    const pozostalePo = po.filter((adres) => adres !== wersja.adres);
    expect(pozostalePo).toEqual(pozostalePrzed);
  });

  it('nowa wersja nie staje na numerze niedostępnego utworu — to właśnie wyjątek', async () => {
    // Niedostępny utwór z danych startowych nie stoi na pozycji 1, więc gdyby
    // zachowanie było takie jak na playliście (N2), wersja trafiłaby na jego
    // numer. Ten test pilnuje, żeby wyjątek nie zniknął po cichu.
    const numer = numeryNiedostepnych()[0];
    expect(numer).toBeGreaterThan(1);

    const { polubione, wersja } = await zamien(numer);

    expect(polubione.pozycje[0].utwor.adres).toBe(wersja.adres);
    expect(polubione.pozycje[numer - 1].utwor.adres).not.toBe(wersja.adres);
  });

  it('wczytane dane zgadzają się ze stanem w Spotify, z numerami od 1', async () => {
    const { polubione, po } = await zamien(numeryNiedostepnych()[0]);

    expect(polubione.pozycje.map((p) => p.utwor?.adres)).toEqual(po);
    expect(polubione.pozycje.map((p) => p.numer)).toEqual(po.map((_, nr) => nr + 1));
    expect(polubione.liczbaUtworow).toBe(po.length);
  });

  it('zamiana w Polubionych nie rusza playlist', async () => {
    const { playlisty } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });
    const przed = playlisty
      .filter((p) => p.id !== 'polubione')
      .map((p) => ({ id: p.id, adresy: p.pozycje.map((poz) => poz.utwor?.adres ?? null) }));

    await zamien(numeryNiedostepnych()[0]);

    const { playlisty: poZamianie } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });
    const po = poZamianie
      .filter((p) => p.id !== 'polubione')
      .map((p) => ({ id: p.id, adresy: p.pozycje.map((poz) => poz.utwor?.adres ?? null) }));

    expect(po).toEqual(przed);
  });

  it('drugi niedostępny utwór zamienia się tak samo', async () => {
    const numery = numeryNiedostepnych();
    expect(numery.length).toBeGreaterThan(1);

    const { utwor, wersja, przed, po } = await zamien(numery[1]);

    expect(po[0]).toBe(wersja.adres);
    expect(po).not.toContain(utwor.adres);
    expect(po).toHaveLength(przed.length);
  });
});
