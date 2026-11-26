/**
 * Niezmiennik N2 (AGENTS.md, specyfikacja sekcja 7, DEC-20):
 * „jedna zamiana zmienia dokładnie te pozycje, na których stoi wybrany
 * niedostępny utwór na tej playliście — zwykle jedną, a przy powtórzeniu
 * wszystkie jego wystąpienia: niedostępny utwór znika, wybrany stoi na tych
 * samych numerach pozycji, pozostałe utwory i ich kolejność są bez zmian”.
 *
 * Plik założony w karcie F06, bo dopiero ona buduje zapis na playliście
 * (docs/plan.md, sekcja 6). Od tej chwili zostaje bez zmian.
 *
 * Wyjątek dla Polubionych utworów (A17: nowa wersja na górze listy) sprawdza
 * karta F09 w swoich plikach — tu chodzi wyłącznie o playlisty, bo tylko one
 * mają numery pozycji.
 *
 * Sposób sprawdzenia jest ten sam, co opisuje specyfikacja: porównanie
 * playlisty przed i po zamianie, czytane z atrapy tą samą drogą, co aplikacja.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { wlaczAtrape } from '../src/atrapa/fetch.js';
import { daneStartowe } from '../src/atrapa/dane-startowe.js';
import { ustawToken, zapomnijToken } from '../src/spotify/zapytania.js';
import { wczytajPozycje, wczytajWszystko } from '../src/spotify/playlisty.js';
import { szukajZamiennikow } from '../src/spotify/szukanie.js';
import { zapiszZamiane } from '../src/spotify/zamiana.js';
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

async function wczytane() {
  const wynik = await wczytajWszystko({ odczekaj: async () => {} });
  return wynik.playlisty;
}

/** Stan playlisty po stronie Spotify: numer pozycji → adres utworu. */
async function stanPlaylisty(idPlaylisty) {
  const pozycje = await wczytajPozycje(idPlaylisty, { konto: KONTO });
  return pozycje.map((p) => ({ numer: p.numer, adres: p.utwor?.adres ?? null }));
}

/**
 * Jedna zamiana: wybiera pierwszą zaproponowaną wersję dla utworu stojącego na
 * podanej pozycji i zapisuje ją.
 */
async function zamien(nazwaPlaylisty, numer) {
  const playlisty = await wczytane();
  const playlista = playlisty.find((p) => p.nazwa === nazwaPlaylisty);
  const utwor = playlista.pozycje.find((p) => p.numer === numer).utwor;
  const { wersje } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj: async () => {} });
  const przed = await stanPlaylisty(playlista.id);

  const wynik = await zapiszZamiane({
    playlista, utwor, adresWybranej: kluczWersji(wersje[0]), odczekaj: async () => {},
  });

  return { playlista, utwor, wersja: wersje[0], przed, po: await stanPlaylisty(playlista.id), wynik };
}

/** Pozycje spoza zamiany zostają na swoich numerach, z tymi samymi utworami. */
function sprawdzReszte(przed, po, numery) {
  const zmienione = new Set(numery);
  expect(po).toHaveLength(przed.length);
  for (const wiersz of przed) {
    if (zmienione.has(wiersz.numer)) continue;
    expect(po.find((x) => x.numer === wiersz.numer).adres).toBe(wiersz.adres);
  }
}

describe('N2 · zamiana zmienia dokładnie pozycje tego utworu, numery bez zmian', () => {
  it('jedna pozycja: wybrany utwór na tym samym numerze, niedostępny znika', async () => {
    const { przed, po, utwor, wersja, wynik } = await zamien('Poranek', 12);

    expect(wynik.numery).toEqual([12]);
    expect(po.find((x) => x.numer === 12).adres).toBe(wersja.adres);
    expect(po.some((x) => x.adres === utwor.adres)).toBe(false);
    sprawdzReszte(przed, po, [12]);
  });

  it('liczba pozycji na playliście się nie zmienia', async () => {
    const { przed, po } = await zamien('Poranek', 12);
    expect(po).toHaveLength(przed.length);
  });

  it('kolejność pozostałych utworów zostaje taka sama', async () => {
    const { przed, po } = await zamien('Wieczór', 10);
    const bezZamienionej = (lista) => lista.filter((x) => x.numer !== 10).map((x) => x.adres);
    expect(bezZamienionej(po)).toEqual(bezZamienionej(przed));
  });

  it('powtórzony utwór: wybrana wersja staje na wszystkich jego numerach (DEC-20)', async () => {
    // Numery bierzemy z układu danych startowych, nie z wpisanej liczby.
    const uklad = dane.uklad.find((u) => u.id === 'pl-podroze');
    const numery = Object.entries(uklad.niedostepne)
      .filter(([, klucz]) => klucz === 'droga-numer-siedem')
      .map(([numer]) => Number(numer))
      .sort((a, b) => a - b);
    expect(numery.length).toBeGreaterThan(1);

    const { przed, po, utwor, wersja, wynik } = await zamien('Podróże', numery[0]);

    expect(wynik.numery).toEqual(numery);
    for (const numer of numery) {
      expect(po.find((x) => x.numer === numer).adres).toBe(wersja.adres);
    }
    expect(po.some((x) => x.adres === utwor.adres)).toBe(false);
    sprawdzReszte(przed, po, numery);
  });

  it('pozycja pierwsza i ostatnia zachowują się tak samo jak każda inna', async () => {
    for (const numer of [1, 25]) {
      dane = daneStartowe();
      atrapa.wylacz();
      atrapa = wlaczAtrape({ uzytkownik: 'uzytkownik-a', dane });
      ustawToken(TOKEN);

      // Dane startowe nie mają niedostępnego utworu na skrajnych pozycjach —
      // dostawiamy go tam, tak jak pozwala karta F00 punkt 3.
      const surowy = atrapa.dopiszUtwor({
        klucz: `skrajna-${numer}`,
        utwor: {
          id: `tr-skrajna-${numer}`, tytul: 'Pusty peron', wykonawcy: ['Modrzew'], album: 'Perony', rok: 2012,
        },
        wersje: [{
          tytul: 'Pusty peron', wykonawcy: ['Modrzew'], album: 'Perony (remaster)', rok: 2021, dostepny: true,
        }],
      });
      dane.playlisty.find((p) => p.id === 'pl-poranek')._pozycje[numer - 1].track = surowy;

      const { przed, po, wersja } = await zamien('Poranek', numer);

      expect(po.find((x) => x.numer === numer).adres).toBe(wersja.adres);
      sprawdzReszte(przed, po, [numer]);
    }
  });

  it('zamiana na jednej playliście nie rusza innych playlist', async () => {
    const przedWieczor = await stanPlaylisty('pl-wieczor');
    const przedPodroze = await stanPlaylisty('pl-podroze');

    await zamien('Poranek', 12);

    expect(await stanPlaylisty('pl-wieczor')).toEqual(przedWieczor);
    expect(await stanPlaylisty('pl-podroze')).toEqual(przedPodroze);
  });
});
