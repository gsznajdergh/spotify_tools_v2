/**
 * Niezmiennik N4 (AGENTS.md, specyfikacja sekcja 7, DEC-20):
 * „po udanej zamianie licznik na E1 jest mniejszy dokładnie o liczbę
 * zamienionych pozycji (zwykle 1; przy powtórzonym utworze o liczbę jego
 * wystąpień), a po nieudanej — bez zmian”.
 *
 * Plik założony w karcie F06, bo dopiero ona buduje zapis (docs/plan.md,
 * sekcja 6). Od tej chwili zostaje bez zmian.
 *
 * Licznik oczekiwany liczymy z danych startowych (DEC-19), nie z liczby
 * wpisanej w test: po karcie F09 do licznika wejdą Polubione i test ma przejść
 * bez podmieniania oczekiwań (docs/plan.md, P9). Polubione mają swój zapis
 * i swoje testy w karcie F09.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { wlaczAtrape } from '../src/atrapa/fetch.js';
import { daneStartowe } from '../src/atrapa/dane-startowe.js';
import { ustawToken, zapomnijToken } from '../src/spotify/zapytania.js';
import { wczytajWszystko } from '../src/spotify/playlisty.js';
import { licznikNiedostepnych } from '../src/spotify/dostepnosc.js';
import { szukajZamiennikow } from '../src/spotify/szukanie.js';
import { nanieszZamiane, zapiszZamiane } from '../src/spotify/zamiana.js';
import { kluczWersji } from '../src/widoki/e4.js';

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

/** Licznik wyliczony z układu danych startowych, osobno od kodu aplikacji. */
function licznikZDanych() {
  const biblioteka = dane.biblioteka['uzytkownik-a'];
  let licznik = 0;
  for (const uklad of dane.uklad) {
    if (!biblioteka.includes(uklad.id)) continue;
    if (uklad.wlasciciel !== 'uzytkownik-a') continue;
    licznik += Object.keys(uklad.niedostepne ?? {}).length;
  }
  return licznik;
}

/** Numery, na których w danych startowych stoi dany niedostępny utwór. */
function numeryZDanych(idPlaylisty, kluczUtworu) {
  const uklad = dane.uklad.find((u) => u.id === idPlaylisty);
  return Object.entries(uklad.niedostepne)
    .filter(([, klucz]) => klucz === kluczUtworu)
    .map(([numer]) => Number(numer))
    .sort((a, b) => a - b);
}

async function wczytane() {
  const wynik = await wczytajWszystko({ odczekaj: async () => {} });
  return wynik.playlisty;
}

/** Zamiana wraz z naniesieniem wyniku na wczytane dane — tak robi to E4. */
async function zamien(playlisty, nazwaPlaylisty, numer) {
  const playlista = playlisty.find((p) => p.nazwa === nazwaPlaylisty);
  const utwor = playlista.pozycje.find((p) => p.numer === numer).utwor;
  const { wersje } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj: async () => {} });

  const wynik = await zapiszZamiane({
    playlista, utwor, adresWybranej: kluczWersji(wersje[0]), odczekaj: async () => {},
  });
  nanieszZamiane({
    playlista,
    numery: wynik.numery,
    nowyUtwor: wersje[0],
    wersjaPlaylisty: wynik.wersjaPlaylisty,
  });
  return wynik;
}

describe('N4 · licznik po udanej i po nieudanej zamianie', () => {
  it('dane startowe dają licznik zgodny z układem z DEC-19', async () => {
    const playlisty = await wczytane();
    expect(licznikNiedostepnych(playlisty)).toBe(licznikZDanych());
  });

  it('po udanej zamianie jednej pozycji licznik jest mniejszy o 1', async () => {
    const playlisty = await wczytane();
    const przed = licznikNiedostepnych(playlisty);

    const wynik = await zamien(playlisty, 'Poranek', 12);

    expect(wynik.numery).toHaveLength(1);
    expect(licznikNiedostepnych(playlisty)).toBe(przed - 1);
  });

  it('po zamianie powtórzonego utworu licznik jest mniejszy o liczbę wystąpień', async () => {
    const numery = numeryZDanych('pl-podroze', 'droga-numer-siedem');
    const playlisty = await wczytane();
    const przed = licznikNiedostepnych(playlisty);

    const wynik = await zamien(playlisty, 'Podróże', numery[0]);

    expect(wynik.numery).toEqual(numery);
    expect(licznikNiedostepnych(playlisty)).toBe(przed - numery.length);
  });

  it('po nieudanym zapisie licznik jest bez zmian', async () => {
    const playlisty = await wczytane();
    const przed = licznikNiedostepnych(playlisty);

    atrapa.scenariusz('blad-zapisu');
    let bylBlad = false;
    try {
      await zamien(playlisty, 'Poranek', 12);
    } catch {
      bylBlad = true;
    }

    expect(bylBlad).toBe(true);
    expect(licznikNiedostepnych(playlisty)).toBe(przed);
  });

  it('po zapisie zatrzymanym zmianą playlisty licznik jest bez zmian (A5)', async () => {
    const playlisty = await wczytane();
    const przed = licznikNiedostepnych(playlisty);

    atrapa.scenariusz('playlista-zmieniona', { razy: 1, sciezka: '/v1/playlists/' });
    let bylBlad = false;
    try {
      await zamien(playlisty, 'Poranek', 12);
    } catch {
      bylBlad = true;
    }

    expect(bylBlad).toBe(true);
    expect(licznikNiedostepnych(playlisty)).toBe(przed);
  });

  it('dwie udane zamiany po kolei zmniejszają licznik o sumę pozycji', async () => {
    const playlisty = await wczytane();
    const przed = licznikNiedostepnych(playlisty);

    const pierwsza = await zamien(playlisty, 'Poranek', 12);
    const druga = await zamien(playlisty, 'Wieczór', 10);

    expect(licznikNiedostepnych(playlisty))
      .toBe(przed - pierwsza.numery.length - druga.numery.length);
  });
});
