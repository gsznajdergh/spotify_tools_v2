/**
 * Karta F06 — zapis zamiany na playliście.
 *
 * Kryteria akceptacji w tym pliku: F06-KA1 … F06-KA5, F06-KA7 … F06-KA11.
 * F06-KA6 sprawdza właściciel ręcznie, na kopii playlisty na swoim koncie —
 * testy automatyczne nie łączą się z prawdziwym Spotify (AGENTS.md).
 *
 * Liczby nie są wpisane w test: licznik niedostępnych i liczbę wystąpień
 * powtórzonego utworu wyliczamy z układu danych startowych
 * (`dane.uklad`, czyli DEC-19), a nie z liczby wklejonej w oczekiwanie
 * (docs/plan.md, sekcja 6 i P9).
 *
 * Stan playlisty „po stronie Spotify” czytamy przez atrapę tą samą drogą, co
 * aplikacja (`wczytajPozycje`), żeby test sprawdzał to, co naprawdę zostało
 * zapisane, a nie to, co aplikacja o tym myśli.
 *
 * Wszystko idzie przez atrapę Spotify; żadne zapytanie nie wychodzi poza nią
 * (F00-KA4, N3).
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { wlaczAtrape } from '../src/atrapa/fetch.js';
import { daneStartowe } from '../src/atrapa/dane-startowe.js';
import {
  BladSesji,
  BladZapisu,
  BladZmienionejPlaylisty,
  ustawToken,
  zapomnijToken,
} from '../src/spotify/zapytania.js';
import { wczytajPlaylisty, wczytajPozycje, wczytajWszystko } from '../src/spotify/playlisty.js';
import { licznikNiedostepnych, naUtwor } from '../src/spotify/dostepnosc.js';
import { szukajZamiennikow } from '../src/spotify/szukanie.js';
import {
  BladNiedokonczonejZamiany,
  BladZablokowanegoZapisu,
  KOMUNIKAT_BRAK_EDYCJI,
  nanieszZamiane,
  numeryDoZamiany,
  zapiszZamiane,
} from '../src/spotify/zamiana.js';
import { komunikatZapisu } from '../src/main.js';
import { wierszeNiedostepnych } from '../src/widoki/e3.js';
import {
  komunikatNiedokonczonejZamiany,
  ETYKIETA_ZAPISZ,
  ETYKIETA_ZAPISYWANIE,
  KOMUNIKAT_BLEDU_ZAPISU,
  KOMUNIKAT_CUDZA_PLAYLISTA,
  KOMUNIKAT_PLAYLISTA_ZMIENIONA,
  kluczWersji,
  widokE4,
} from '../src/widoki/e4.js';
import { KOMUNIKAT_ZAPISANO, toast } from '../src/widoki/sesja.js';

const TOKEN = 'atrapa-token-dostepu';

/** Konto, z którego bierze się `market` (D3). */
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

// ---------------------------------------------------------------------------
// Pomocnicze
// ---------------------------------------------------------------------------

/** Playlisty z pozycjami, dokładnie tak jak widzi je E1. */
async function wczytane() {
  const wynik = await wczytajWszystko({ odczekaj: async () => {} });
  return wynik.playlisty;
}

function playlistaPoNazwie(playlisty, nazwa) {
  return playlisty.find((p) => p.nazwa === nazwa);
}

function pozycja(playlista, numer) {
  return playlista.pozycje.find((p) => p.numer === numer);
}

/** Stan playlisty po stronie Spotify: numer pozycji → adres utworu. */
async function pozycjeWSpotify(idPlaylisty) {
  const pozycje = await wczytajPozycje(idPlaylisty, { konto: KONTO });
  return pozycje.map((p) => ({ numer: p.numer, adres: p.utwor?.adres ?? null }));
}

/** Liczba utworów playlisty, tak jak podaje ją Spotify (`items.total`). */
function liczbaUtworowWSpotify(idPlaylisty) {
  return dane.playlisty.find((p) => p.id === idPlaylisty)?.items?.total ?? null;
}

/**
 * Licznik niedostępnych wyliczony z układu danych startowych (DEC-19), nie
 * z kodu aplikacji: niedostępne pozycje na playlistach, które użytkownik A
 * widzi na E1 i może edytować.
 */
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

/** Numery pozycji, na których w danych startowych stoi dany niedostępny utwór. */
function numeryZDanych(idPlaylisty, kluczUtworu) {
  const uklad = dane.uklad.find((u) => u.id === idPlaylisty);
  return Object.entries(uklad?.niedostepne ?? {})
    .filter(([, klucz]) => klucz === kluczUtworu)
    .map(([numer]) => Number(numer))
    .sort((a, b) => a - b);
}

/** Pierwsza dostępna wersja, którą zaproponuje E4 dla tego utworu. */
async function pierwszaWersja(utwor) {
  const { wersje } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj: async () => {} });
  expect(wersje.length).toBeGreaterThan(0);
  return wersje[0];
}

/** Zapisy (POST/PUT/DELETE), które atrapa obsłużyła. */
function zapisy() {
  return atrapa.zapisy;
}

/**
 * Przepuszcza wszystko poza `DELETE`, który dostaje 500.
 *
 * Tak symulujemy trzeci stan zapisu: dodanie przeszło, usunięcie nie
 * (F06-KA11). Scenariusz atrapy „blad-zapisu” tu nie wystarczy, bo przewraca
 * już pierwsze zapytanie zmieniające dane, czyli `POST`. `DELETE` nie dochodzi
 * wtedy do atrapy, więc nie ma go też w `atrapa.zapisy`.
 *
 * @returns {Function} przywraca atrapę
 */
function zepsujUsuwanie({ status = 500 } = {}) {
  const atrapaFetch = globalThis.fetch;
  globalThis.fetch = async (zasob, opcje = {}) => (
    (opcje.method ?? 'GET').toUpperCase() === 'DELETE'
      ? new Response(JSON.stringify({ error: { status, message: 'Blad kroku usuwania' } }), {
        status,
        headers: { 'content-type': 'application/json' },
      })
      : atrapaFetch(zasob, opcje)
  );
  return () => { globalThis.fetch = atrapaFetch; };
}

/**
 * Sam przycisk „Zapisz” z HTML ekranu E4, od znacznika do znacznika.
 *
 * Stan przycisku sprawdzamy na nim, nie na całym ekranie: `aria-disabled`
 * i `disabled` pojawią się na E4 także przy innych elementach — w karcie F07
 * na przyciskach odsłuchu dla konta bez Premium (design.md, sekcja 13).
 * Oczekiwanie postawione na całym HTML pękłoby wtedy bez winy karty F06
 * (znalezisko Z5 z weryfikacji Fazy C).
 */
function przyciskZapisu(html) {
  return html.match(/<button[^>]*data-akcja="zapisz-zamiane"[\s\S]*?<\/button>/)?.[0] ?? '';
}

/**
 * Podstawia niedostępny utwór na wskazanej pozycji playlisty w atrapie.
 *
 * Dane startowe nie mają niedostępnego utworu ani na pierwszej, ani na
 * ostatniej pozycji, a F06-KA1 wymaga obu — dopisujemy przypadek, tak jak
 * pozwala karta F00 punkt 3. Utwór i jego wersje zakłada `dopiszUtwor`,
 * więc wyszukiwanie na E4 go znajdzie.
 */
function postawNiedostepny({ idPlaylisty, numer, klucz, tytul }) {
  const surowy = atrapa.dopiszUtwor({
    klucz,
    utwor: { id: `tr-${klucz}`, tytul, wykonawcy: ['Ola Wrona'], album: 'Mosty', rok: 2009 },
    wersje: [
      { tytul, wykonawcy: ['Ola Wrona'], album: 'Mosty (remaster)', rok: 2022, dostepny: true },
      { tytul: `${tytul} - Live`, wykonawcy: ['Ola Wrona'], album: 'Na żywo', rok: 2018, dostepny: true },
    ],
  });
  const playlista = dane.playlisty.find((p) => p.id === idPlaylisty);
  playlista._pozycje[numer - 1].track = surowy;
  return surowy;
}

/**
 * Jedna zamiana od początku do końca, tak jak robi to ekran E4: wczytanie,
 * wyszukanie wersji, wybór pierwszej, zapis i naniesienie wyniku na dane.
 */
async function zamien({ nazwaPlaylisty, numer }) {
  const playlisty = await wczytane();
  const playlista = playlistaPoNazwie(playlisty, nazwaPlaylisty);
  const utwor = pozycja(playlista, numer).utwor;
  const wersja = await pierwszaWersja(utwor);
  const przed = await pozycjeWSpotify(playlista.id);

  const wynik = await zapiszZamiane({
    playlista,
    utwor,
    adresWybranej: kluczWersji(wersja),
    odczekaj: async () => {},
  });

  return { playlisty, playlista, utwor, wersja, przed, wynik };
}

/** Sprawdza, że poza podanymi numerami nic się nie przesunęło (N2). */
function resztaBezZmian(przed, po, numery) {
  const zmienione = new Set(numery);
  expect(po).toHaveLength(przed.length);
  for (const wiersz of przed) {
    if (zmienione.has(wiersz.numer)) continue;
    const teraz = po.find((x) => x.numer === wiersz.numer);
    expect(teraz.adres).toBe(wiersz.adres);
  }
}

// ---------------------------------------------------------------------------

describe('F06-KA1 · wybrana wersja staje na pozycjach niedostępnego utworu (N2, DEC-20)', () => {
  it('pozycja 12 na „Poranku”: nowa wersja na 12, nadal 25 utworów, reszta bez zmian', async () => {
    const { playlista, wersja, przed } = await zamien({ nazwaPlaylisty: 'Poranek', numer: 12 });

    const po = await pozycjeWSpotify(playlista.id);
    expect(po.find((x) => x.numer === 12).adres).toBe(wersja.adres);
    expect(po).toHaveLength(25);
    expect(liczbaUtworowWSpotify(playlista.id)).toBe(25);
    resztaBezZmian(przed, po, [12]);
  });

  it('pozycja pierwsza: nowa wersja na 1, reszta bez zmian', async () => {
    postawNiedostepny({
      idPlaylisty: 'pl-poranek', numer: 1, klucz: 'pierwsza-pozycja', tytul: 'Siedem mostów',
    });

    const { playlista, wersja, przed } = await zamien({ nazwaPlaylisty: 'Poranek', numer: 1 });

    const po = await pozycjeWSpotify(playlista.id);
    expect(po.find((x) => x.numer === 1).adres).toBe(wersja.adres);
    expect(po).toHaveLength(25);
    resztaBezZmian(przed, po, [1]);
  });

  it('pozycja ostatnia: nowa wersja na 25, reszta bez zmian', async () => {
    postawNiedostepny({
      idPlaylisty: 'pl-poranek', numer: 25, klucz: 'ostatnia-pozycja', tytul: 'Cień wieży',
    });

    const { playlista, wersja, przed } = await zamien({ nazwaPlaylisty: 'Poranek', numer: 25 });

    const po = await pozycjeWSpotify(playlista.id);
    expect(po.find((x) => x.numer === 25).adres).toBe(wersja.adres);
    expect(po).toHaveLength(25);
    resztaBezZmian(przed, po, [25]);
  });

  it('powtórzony utwór na „Podróżach”: nowa wersja na 15 i na 25, nadal 25 utworów', async () => {
    const numery = numeryZDanych('pl-podroze', 'droga-numer-siedem');
    expect(numery).toHaveLength(2);

    const { playlista, utwor, wersja, przed, wynik } = await zamien({
      nazwaPlaylisty: 'Podróże', numer: numery[0],
    });

    // Jedno kliknięcie obejmuje wszystkie wystąpienia na tej playliście.
    expect(wynik.numery).toEqual(numery);

    const po = await pozycjeWSpotify(playlista.id);
    for (const numer of numery) {
      expect(po.find((x) => x.numer === numer).adres).toBe(wersja.adres);
    }
    expect(po).toHaveLength(25);
    expect(liczbaUtworowWSpotify(playlista.id)).toBe(25);
    resztaBezZmian(przed, po, numery);

    // Starego utworu nie ma już nigdzie na tej playliście.
    expect(po.filter((x) => x.adres === utwor.adres)).toHaveLength(0);
  });

  it('zamiana na jednej playliście nie rusza tego samego utworu na innych', async () => {
    const playlisty = await wczytane();
    const podroze = playlistaPoNazwie(playlisty, 'Podróże');
    const utwor = pozycja(podroze, numeryZDanych('pl-podroze', 'droga-numer-siedem')[0]).utwor;

    // Ten sam niedostępny utwór dostawiamy na „Wieczór” — to osobna zamiana
    // („Zamień wszędzie” jest w „Później”, A7).
    const wieczor = dane.playlisty.find((p) => p.id === 'pl-wieczor');
    wieczor._pozycje[1].track = dane.playlisty
      .find((p) => p.id === 'pl-podroze')._pozycje[14].track;
    const przedWieczor = await pozycjeWSpotify('pl-wieczor');

    const wersja = await pierwszaWersja(utwor);
    await zapiszZamiane({
      playlista: podroze,
      utwor,
      adresWybranej: kluczWersji(wersja),
      odczekaj: async () => {},
    });

    expect(await pozycjeWSpotify('pl-wieczor')).toEqual(przedWieczor);
  });
});

describe('F06-KA2 · po udanej zamianie licznik mniejszy o 1, wiersz znika z E3 (N4)', () => {
  it('licznik spada o jedną pozycję, a E3 ma o jeden wiersz mniej', async () => {
    const { playlisty, playlista, wersja, wynik } = await zamien({
      nazwaPlaylisty: 'Poranek', numer: 12,
    });

    const licznikPrzed = licznikZDanych();
    const wierszyPrzed = wierszeNiedostepnych(playlisty).length;
    expect(licznikNiedostepnych(playlisty)).toBe(licznikPrzed);

    nanieszZamiane({
      playlista,
      numery: wynik.numery,
      nowyUtwor: wersja,
      wersjaPlaylisty: wynik.wersjaPlaylisty,
    });

    expect(licznikNiedostepnych(playlisty)).toBe(licznikPrzed - 1);
    expect(wierszeNiedostepnych(playlisty)).toHaveLength(wierszyPrzed - 1);
  });

  it('ekran źródłowy dostaje komunikat „Zapisano…” jako toast', () => {
    expect(KOMUNIKAT_ZAPISANO).toBe('Zapisano. Utwór został zastąpiony.');
    const html = toast(KOMUNIKAT_ZAPISANO);
    expect(html).toContain(KOMUNIKAT_ZAPISANO);
    expect(html).toContain('role="status"');
  });
});

describe('F06-KA3 · błąd zapisu: komunikat, wybór zostaje, licznik bez zmian (A4)', () => {
  it('playlista zostaje bez zmian, a aplikacja nie ponawia zapisu sama', async () => {
    const playlisty = await wczytane();
    const playlista = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(playlista, 12).utwor;
    const wersja = await pierwszaWersja(utwor);
    const przed = await pozycjeWSpotify(playlista.id);
    const licznikPrzed = licznikNiedostepnych(playlisty);

    atrapa.scenariusz('blad-zapisu');

    let powod = null;
    try {
      await zapiszZamiane({
        playlista, utwor, adresWybranej: kluczWersji(wersja), odczekaj: async () => {},
      });
    } catch (e) {
      powod = e;
    }

    expect(powod).toBeInstanceOf(BladZapisu);
    expect(await pozycjeWSpotify(playlista.id)).toEqual(przed);
    expect(liczbaUtworowWSpotify(playlista.id)).toBe(25);
    expect(licznikNiedostepnych(playlisty)).toBe(licznikPrzed);
    // Jedna próba zapisu, bez automatycznego ponowienia (A4).
    expect(zapisy()).toHaveLength(1);
    expect(zapisy()[0].metoda).toBe('POST');
  });

  it('E4 pokazuje komunikat z karty, zaznaczenie zostaje, „Zapisz” jest aktywny', async () => {
    const playlisty = await wczytane();
    const playlista = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(playlista, 12).utwor;
    const { wersje, tryb } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj: async () => {} });
    const wybrana = kluczWersji(wersje[0]);

    const html = widokE4({
      playlista,
      numer: 12,
      utwor,
      skad: 'e2',
      wersje,
      tryb,
      wybrana,
      bladZapisu: { komunikat: KOMUNIKAT_BLEDU_ZAPISU, wariant: 'blad' },
    });

    expect(html).toContain(KOMUNIKAT_BLEDU_ZAPISU);
    expect(html).toContain('role="alert"');
    expect(html).toContain('checked');
    // Przycisk wraca do stanu aktywnego (design.md, sekcja 13).
    const przycisk = przyciskZapisu(html);
    expect(przycisk).toContain(ETYKIETA_ZAPISZ);
    expect(przycisk).not.toContain('disabled');
    expect(przycisk).not.toContain(ETYKIETA_ZAPISYWANIE);
  });

  it.each([
    ['za-duzo-zapytan'],
    ['przydzial-wyczerpany'],
  ])('%s przy zapisie jest traktowane jak błąd zapisu, bez ponawiania', async (nazwaScenariusza) => {
    const playlisty = await wczytane();
    const playlista = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(playlista, 12).utwor;
    const wersja = await pierwszaWersja(utwor);

    atrapa.scenariusz(nazwaScenariusza, { sciezka: '/v1/playlists/pl-poranek/items' });

    let powod = null;
    try {
      await zapiszZamiane({
        playlista, utwor, adresWybranej: kluczWersji(wersja), odczekaj: async () => {},
      });
    } catch (e) {
      powod = e;
    }

    expect(komunikatZapisu(powod).komunikat).toBe(KOMUNIKAT_BLEDU_ZAPISU);
    // Jedna próba: przy zapisie nie ponawiamy nawet po 429 (A4).
    expect(zapisy()).toHaveLength(1);
  });
});

describe('F06-KA4 · playlista zmieniła się od wczytania (A5, D9)', () => {
  it('nic nie jest zapisywane, a E4 pokazuje komunikat z karty', async () => {
    const playlisty = await wczytane();
    const playlista = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(playlista, 12).utwor;
    const wersja = await pierwszaWersja(utwor);
    const przed = await pozycjeWSpotify(playlista.id);

    atrapa.scenariusz('playlista-zmieniona', { razy: 1, sciezka: '/v1/playlists/' });

    let powod = null;
    try {
      await zapiszZamiane({
        playlista, utwor, adresWybranej: kluczWersji(wersja), odczekaj: async () => {},
      });
    } catch (e) {
      powod = e;
    }

    expect(powod).toBeInstanceOf(BladZmienionejPlaylisty);
    expect(zapisy()).toEqual([]);
    expect(await pozycjeWSpotify(playlista.id)).toEqual(przed);

    const html = widokE4({
      playlista,
      numer: 12,
      utwor,
      skad: 'e2',
      wersje: [wersja],
      wybrana: kluczWersji(wersja),
      bladZapisu: { komunikat: KOMUNIKAT_PLAYLISTA_ZMIENIONA, wariant: 'ostrzezenie' },
    });
    expect(html).toContain(KOMUNIKAT_PLAYLISTA_ZMIENIONA);
  });

  it('zgodna wersja playlisty przepuszcza zapis, a sprawdzenie to jedno zapytanie', async () => {
    const playlisty = await wczytane();
    const playlista = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(playlista, 12).utwor;
    const wersja = await pierwszaWersja(utwor);

    const przedZapytania = atrapa.zapytania.length;
    await zapiszZamiane({
      playlista, utwor, adresWybranej: kluczWersji(wersja), odczekaj: async () => {},
    });

    // Koszt zapisu: sprawdzenie wersji + POST + DELETE (docs/plan.md, D9).
    expect(atrapa.zapytania.length - przedZapytania).toBe(3);
    expect(zapisy().map((z) => z.metoda)).toEqual(['POST', 'DELETE']);
  });
});

describe('F06-KA5 · dwa szybkie kliknięcia „Zapisz” dają jedną zamianę', () => {
  it('drugie kliknięcie nie uruchamia drugiego zapisu', async () => {
    const playlisty = await wczytane();
    const playlista = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(playlista, 12).utwor;
    const wersja = await pierwszaWersja(utwor);
    const opcje = {
      playlista, utwor, adresWybranej: kluczWersji(wersja), odczekaj: async () => {},
    };

    // Bez `await` między wywołaniami — tak wygląda dwuklik.
    const pierwszy = zapiszZamiane(opcje);
    const drugi = zapiszZamiane(opcje);
    await Promise.all([pierwszy, drugi]);

    expect(zapisy().filter((z) => z.metoda === 'POST')).toHaveLength(1);
    expect(zapisy().filter((z) => z.metoda === 'DELETE')).toHaveLength(1);

    const po = await pozycjeWSpotify(playlista.id);
    expect(po).toHaveLength(25);
    expect(po.filter((x) => x.adres === wersja.adres)).toHaveLength(1);
  });

  it('zapis innej pozycji nie dostaje wyniku zapisu, który już trwa', async () => {
    const playlisty = await wczytane();
    const playlista = playlistaPoNazwie(playlisty, 'Poranek');
    const pierwszaPozycja = pozycja(playlista, 12).utwor;
    const drugaPozycja = pozycja(playlista, 20).utwor;
    const wersjaA = await pierwszaWersja(pierwszaPozycja);
    const wersjaB = await pierwszaWersja(drugaPozycja);

    const a = zapiszZamiane({
      playlista, utwor: pierwszaPozycja, adresWybranej: kluczWersji(wersjaA), odczekaj: async () => {},
    });
    const b = zapiszZamiane({
      playlista, utwor: drugaPozycja, adresWybranej: kluczWersji(wersjaB), odczekaj: async () => {},
    });

    // To są dwa osobne zapisy, nie jeden oddany dwa razy (znalezisko Z8
    // z weryfikacji Fazy C). Czy oba się udadzą, to inna sprawa: dwa zapisy
    // naraz na tej samej playliście mogą się rozminąć na sprawdzeniu wersji
    // (A5) i wtedy drugi kończy się błędem — ale swoim, nie cudzym.
    expect(b).not.toBe(a);

    const wynikA = await a.catch((powod) => powod);
    const wynikB = await b.catch((powod) => powod);
    expect(wynikB).not.toBe(wynikA);
  });

  it('w trakcie zapisu „Zapisz” pokazuje „Zapisywanie…” i jest nieaktywny', async () => {
    const playlisty = await wczytane();
    const playlista = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(playlista, 12).utwor;
    const wersja = await pierwszaWersja(utwor);

    const html = widokE4({
      playlista,
      numer: 12,
      utwor,
      skad: 'e2',
      wersje: [wersja],
      wybrana: kluczWersji(wersja),
      zapisywanie: true,
    });

    const przycisk = przyciskZapisu(html);
    expect(przycisk).toContain(ETYKIETA_ZAPISYWANIE);
    expect(przycisk).toContain('aria-disabled="true"');
    expect(przycisk).toContain('disabled');
  });
});

describe('F06-KA7 · zapis na cudzej playliście jest blokowany przed wysłaniem (N5)', () => {
  it('aplikacja nie wysyła do Spotify ani jednego zapytania', async () => {
    const wszystkie = await wczytajPlaylisty({
      konto: { id: 'uzytkownik-a', kraj: 'PL' },
      tylkoDoEdycji: false,
    });
    const cudza = wszystkie.find((p) => p.id === dane.obserwowanaId);
    expect(cudza.mozliwaEdycja).toBe(false);

    // Wywołanie z pominięciem interfejsu: ktoś podstawia pozycję i adres
    // wprost do modułu zapisu.
    const utwor = naUtwor(dane.playlisty.find((p) => p.id === 'pl-poranek')._pozycje[11].track);
    cudza.pozycje = [{ numer: 3, rodzaj: 'utwor', utwor }];

    const przedZapytania = atrapa.zapytania.length;
    let powod = null;
    try {
      await zapiszZamiane({
        playlista: cudza,
        utwor,
        adresWybranej: 'spotify:track:cokolwiek',
        odczekaj: async () => {},
      });
    } catch (e) {
      powod = e;
    }

    expect(powod).toBeInstanceOf(BladZablokowanegoZapisu);
    expect(powod.message).toBe(KOMUNIKAT_BRAK_EDYCJI);
    expect(atrapa.zapytania.length).toBe(przedZapytania);
    expect(zapisy()).toEqual([]);
  });

  it('E4 cudzej playlisty nie ma przycisku „Zapisz”', async () => {
    const wszystkie = await wczytajPlaylisty({
      konto: { id: 'uzytkownik-a', kraj: 'PL' },
      tylkoDoEdycji: false,
    });
    const cudza = wszystkie.find((p) => p.id === dane.obserwowanaId);
    const utwor = naUtwor(dane.playlisty.find((p) => p.id === 'pl-poranek')._pozycje[11].track);

    const html = widokE4({ playlista: cudza, numer: 3, utwor, skad: 'e2' });

    expect(html).toContain(KOMUNIKAT_CUDZA_PLAYLISTA);
    expect(html).not.toContain('data-akcja="zapisz-zamiane"');
  });
});

describe('F06-KA8 · ścieżka E1 → E2 → E4 bez „Zapisz” nie zapisuje niczego (N1)', () => {
  it('wybór wersji i „Anuluj” nie wywołują żadnej operacji zapisu', async () => {
    const playlisty = await wczytane();
    const playlista = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(playlista, 12).utwor;
    const { wersje, tryb } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj: async () => {} });

    // Użytkownik wybiera wersję i wraca — ekran rysuje się z wyborem, ale
    // zapis nie jest wywoływany.
    const html = widokE4({
      playlista, numer: 12, utwor, skad: 'e2', wersje, tryb, wybrana: kluczWersji(wersje[0]),
    });

    expect(html).toContain('checked');
    expect(html).toContain('href="#playlista/pl-poranek"');
    expect(html).toContain('Anuluj');
    expect(zapisy()).toEqual([]);
  });

  it('wejście z E3 wraca na E3, też bez zapisu', async () => {
    const playlisty = await wczytane();
    const playlista = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(playlista, 12).utwor;

    const html = widokE4({ playlista, numer: 12, utwor, skad: 'e3', wersje: [] });

    expect(html).toContain('href="#niedostepne"');
    expect(zapisy()).toEqual([]);
  });
});

describe('F06-KA9 · cała ścieżka z zapisem nie wychodzi poza Spotify (N3)', () => {
  // Druga połowa dowodu z F06-KA9 — „token nie pojawia się w adresie strony” —
  // leży w `testy/f01-logowanie.test.js` (F01-KA3), bo adres strony ustawia
  // logowanie, nie zapis. Tamtego testu nie dublujemy tutaj.
  it('wszystkie wywołania idą do Spotify, token tylko w nagłówku, konsola czysta', async () => {
    const logi = [vi.spyOn(console, 'log'), vi.spyOn(console, 'error'), vi.spyOn(console, 'warn')];

    try {
      const { playlista, wynik, wersja } = await zamien({ nazwaPlaylisty: 'Poranek', numer: 12 });
      nanieszZamiane({
        playlista, numery: wynik.numery, nowyUtwor: wersja, wersjaPlaylisty: wynik.wersjaPlaylisty,
      });

      expect(atrapa.odrzuconeAdresy).toEqual([]);
      expect(atrapa.bezTokenu).toEqual([]);
      expect(atrapa.zapytania.length).toBeGreaterThan(0);

      for (const zapytanie of atrapa.zapytania) {
        expect(zapytanie.sciezka).not.toContain(TOKEN);
        for (const wartosc of Object.values(zapytanie.parametry)) {
          expect(String(wartosc)).not.toContain(TOKEN);
        }
      }

      for (const log of logi) expect(log).not.toHaveBeenCalled();
    } finally {
      for (const log of logi) log.mockRestore();
    }
  });
});

describe('F06-KA10 · powtórzony utwór: licznik mniejszy o liczbę wystąpień (N4, DEC-20)', () => {
  it('licznik spada o 2, a z E3 znika jeden wiersz', async () => {
    const numery = numeryZDanych('pl-podroze', 'droga-numer-siedem');
    const { playlisty, playlista, wersja, wynik } = await zamien({
      nazwaPlaylisty: 'Podróże', numer: numery[0],
    });

    const licznikPrzed = licznikZDanych();
    const wierszyPrzed = wierszeNiedostepnych(playlisty).length;
    expect(licznikNiedostepnych(playlisty)).toBe(licznikPrzed);

    nanieszZamiane({
      playlista, numery: wynik.numery, nowyUtwor: wersja, wersjaPlaylisty: wynik.wersjaPlaylisty,
    });

    // Powtórzenie to jeden wiersz na E3, ale dwie pozycje w liczniku (A7).
    expect(licznikNiedostepnych(playlisty)).toBe(licznikPrzed - numery.length);
    expect(wierszeNiedostepnych(playlisty)).toHaveLength(wierszyPrzed - 1);
  });
});

describe('F06-KA11 · dodanie przeszło, usunięcie nie — trzeci stan zapisu (Z1)', () => {
  it('komunikat mówi prawdę o playliście, a licznik się nie zmienia', async () => {
    const playlisty = await wczytane();
    const playlista = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(playlista, 12).utwor;
    const wersja = await pierwszaWersja(utwor);
    const licznikPrzed = licznikNiedostepnych(playlisty);

    const przywroc = zepsujUsuwanie();
    let powod = null;
    try {
      await zapiszZamiane({
        playlista, utwor, adresWybranej: kluczWersji(wersja), odczekaj: async () => {},
      });
    } catch (e) {
      powod = e;
    }
    przywroc();

    expect(powod).toBeInstanceOf(BladNiedokonczonejZamiany);
    expect(powod.numery).toEqual([12]);

    const komunikat = komunikatZapisu(powod).komunikat;
    expect(komunikat).toBe(komunikatNiedokonczonejZamiany([12]));
    expect(komunikat).toContain('pozycję 12');
    // Najważniejsze: nie wolno powiedzieć, że playlista jest bez zmian.
    expect(komunikat).not.toContain('Playlista jest bez zmian');
    expect(komunikat).not.toBe(KOMUNIKAT_BLEDU_ZAPISU);

    // Playlista w Spotify NAPRAWDĘ jest zmieniona: nowa wersja na 12,
    // stary niedostępny utwór zjechał na 13, razem 26 pozycji.
    const po = await pozycjeWSpotify(playlista.id);
    expect(po).toHaveLength(26);
    expect(po.find((x) => x.numer === 12).adres).toBe(wersja.adres);
    expect(po.find((x) => x.numer === 13).adres).toBe(utwor.adres);

    // Licznik bez zmian (N4) i żadnego zapytania więcej: do atrapy doszedł
    // sam `POST`, bo `DELETE` przewróciliśmy przed nią.
    expect(licznikNiedostepnych(playlisty)).toBe(licznikPrzed);
    expect(zapisy().map((z) => z.metoda)).toEqual(['POST']);
  });

  it('przy powtórzonym utworze komunikat podaje numery, na których wersja naprawdę stoi', async () => {
    const numery = numeryZDanych('pl-podroze', 'droga-numer-siedem');
    const playlisty = await wczytane();
    const playlista = playlistaPoNazwie(playlisty, 'Podróże');
    const utwor = pozycja(playlista, numery[0]).utwor;
    const wersja = await pierwszaWersja(utwor);

    const przywroc = zepsujUsuwanie();
    let powod = null;
    try {
      await zapiszZamiane({
        playlista, utwor, adresWybranej: kluczWersji(wersja), odczekaj: async () => {},
      });
    } catch (e) {
      powod = e;
    }
    przywroc();

    // Numery czytamy z playlisty, nie wyliczamy w teście: dopóki stary utwór
    // nie został usunięty, nowe wersje stoją dalej niż pozycje sprzed zapisu
    // (przy 15 i 25 — na 15 i 26). Komunikat ma podać to, co użytkownik
    // naprawdę zobaczy w Spotify (znalezisko Z10).
    const po = await pozycjeWSpotify(playlista.id);
    const naprawde = po.filter((x) => x.adres === wersja.adres).map((x) => x.numer);
    expect(naprawde).toHaveLength(numery.length);
    expect(powod.numery).toEqual(naprawde);
    expect(komunikatZapisu(powod).komunikat)
      .toContain(`pozycje ${naprawde[0]} i ${naprawde[1]}`);
  });

  it('gdy padnie drugie dodanie, komunikat mówi o pozycji, która już stoi', async () => {
    const numery = numeryZDanych('pl-podroze', 'droga-numer-siedem');
    const playlisty = await wczytane();
    const playlista = playlistaPoNazwie(playlisty, 'Podróże');
    const utwor = pozycja(playlista, numery[0]).utwor;
    const wersja = await pierwszaWersja(utwor);

    // Pierwsze wstawienie przechodzi, drugie pada. Playlista JEST wtedy
    // zmieniona, więc to też trzeci stan, nie „playlista bez zmian”.
    const atrapaFetch = globalThis.fetch;
    let postow = 0;
    globalThis.fetch = async (zasob, opcje = {}) => {
      if ((opcje.method ?? 'GET').toUpperCase() === 'POST') {
        postow += 1;
        if (postow === 2) {
          return new Response(JSON.stringify({ error: { status: 500, message: 'Blad dodawania' } }), {
            status: 500,
            headers: { 'content-type': 'application/json' },
          });
        }
      }
      return atrapaFetch(zasob, opcje);
    };

    let powod = null;
    try {
      await zapiszZamiane({
        playlista, utwor, adresWybranej: kluczWersji(wersja), odczekaj: async () => {},
      });
    } catch (e) {
      powod = e;
    }
    globalThis.fetch = atrapaFetch;

    expect(powod).toBeInstanceOf(BladNiedokonczonejZamiany);
    const po = await pozycjeWSpotify(playlista.id);
    const naprawde = po.filter((x) => x.adres === wersja.adres).map((x) => x.numer);
    expect(powod.numery).toEqual(naprawde);
    expect(komunikatZapisu(powod).komunikat).not.toContain('Playlista jest bez zmian');
  });

  it('brak połączenia po udanym dodaniu też dostaje przycisk „Spróbuj ponownie”', async () => {
    const playlisty = await wczytane();
    const playlista = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(playlista, 12).utwor;
    const wersja = await pierwszaWersja(utwor);

    // Połączenie zrywa się dopiero na usuwaniu, czyli po dodaniu nowej wersji.
    const atrapaFetch = globalThis.fetch;
    globalThis.fetch = async (zasob, opcje = {}) => {
      if ((opcje.method ?? 'GET').toUpperCase() === 'DELETE') throw new TypeError('Failed to fetch');
      return atrapaFetch(zasob, opcje);
    };
    let powod = null;
    try {
      await zapiszZamiane({
        playlista, utwor, adresWybranej: kluczWersji(wersja), odczekaj: async () => {},
      });
    } catch (e) {
      powod = e;
    }
    globalThis.fetch = atrapaFetch;

    // Komunikat mówi o trzecim stanie, bo playlista jest zmieniona (F06-KA11),
    // ale przycisk z sekcji 9 specyfikacji należy się i tutaj (znalezisko Z14).
    expect(powod).toBeInstanceOf(BladNiedokonczonejZamiany);
    const opis = komunikatZapisu(powod);
    expect(opis.komunikat).toContain('sprawdź pozycję 12');
    expect(opis.ponowienie).toBe(true);

    const html = widokE4({
      playlista, numer: 12, utwor, skad: 'e2', wersje: [wersja], wybrana: kluczWersji(wersja), bladZapisu: opis,
    });
    expect(html).toMatch(/data-akcja="zapisz-zamiane"[^>]*>\s*Spróbuj ponownie/);
  });

  it('inne błędy zapisu nie dostają przycisku „Spróbuj ponownie”', async () => {
    const playlisty = await wczytane();
    const playlista = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(playlista, 12).utwor;
    const wersja = await pierwszaWersja(utwor);

    const przywroc = zepsujUsuwanie();
    let powod = null;
    try {
      await zapiszZamiane({
        playlista, utwor, adresWybranej: kluczWersji(wersja), odczekaj: async () => {},
      });
    } catch (e) {
      powod = e;
    }
    przywroc();

    expect(komunikatZapisu(powod).ponowienie).toBeFalsy();
  });

  it('komunikat odmienia „pozycję” według liczby pozycji, tak jak opisuje karta', () => {
    expect(komunikatNiedokonczonejZamiany([12])).toContain('sprawdź pozycję 12');
    expect(komunikatNiedokonczonejZamiany([15, 26])).toContain('sprawdź pozycje 15 i 26');
    expect(komunikatNiedokonczonejZamiany([3, 7, 9])).toContain('sprawdź pozycje 3, 7 i 9');
  });

  it('gdy nie zdąży dodać nic, komunikat mówi o playliście bez zmian', async () => {
    const playlisty = await wczytane();
    const playlista = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(playlista, 12).utwor;
    const wersja = await pierwszaWersja(utwor);
    const przed = await pozycjeWSpotify(playlista.id);

    atrapa.scenariusz('blad-zapisu');
    let powod = null;
    try {
      await zapiszZamiane({
        playlista, utwor, adresWybranej: kluczWersji(wersja), odczekaj: async () => {},
      });
    } catch (e) {
      powod = e;
    }

    // Nic nie zostało dodane, więc F06-KA3 mówi prawdę i zostaje.
    expect(powod).not.toBeInstanceOf(BladNiedokonczonejZamiany);
    expect(komunikatZapisu(powod).komunikat).toBe(KOMUNIKAT_BLEDU_ZAPISU);
    expect(await pozycjeWSpotify(playlista.id)).toEqual(przed);
  });

  it('wygaśnięcie sesji przy usuwaniu zostaje błędem sesji, nie trzecim stanem', async () => {
    const playlisty = await wczytane();
    const playlista = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(playlista, 12).utwor;
    const wersja = await pierwszaWersja(utwor);

    // 401 dokładnie na kroku usuwania. Bez podłączonego odnawiania kończy się
    // to „Sesją wygasłą” (F01-KA5), a nie trzecim stanem — bo zapytania
    // usuwającego Spotify nie wykonało.
    const przywroc = zepsujUsuwanie({ status: 401 });
    let powod = null;
    try {
      await zapiszZamiane({
        playlista, utwor, adresWybranej: kluczWersji(wersja), odczekaj: async () => {},
      });
    } catch (e) {
      powod = e;
    }
    przywroc();

    expect(powod).toBeInstanceOf(BladSesji);
    expect(powod).not.toBeInstanceOf(BladNiedokonczonejZamiany);
  });
});

describe('F06 · przypadki brzegowe z karty', () => {
  it('brak połączenia: komunikat z sekcji 9, playlista i licznik bez zmian', async () => {
    const playlisty = await wczytane();
    const playlista = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(playlista, 12).utwor;
    const wersja = await pierwszaWersja(utwor);
    const licznikPrzed = licznikNiedostepnych(playlisty);

    atrapa.scenariusz('brak-polaczenia', { sciezka: '/v1/playlists/' });

    let powod = null;
    try {
      await zapiszZamiane({
        playlista, utwor, adresWybranej: kluczWersji(wersja), odczekaj: async () => {},
      });
    } catch (e) {
      powod = e;
    }

    const opis = komunikatZapisu(powod);
    expect(opis.komunikat).toBe('Brak połączenia ze Spotify. Sprawdź internet i spróbuj ponownie.');
    expect(licznikNiedostepnych(playlisty)).toBe(licznikPrzed);

    // Specyfikacja, sekcja 9: ten komunikat ma przycisk „Spróbuj ponownie”,
    // a na E4 powtarza on zapis, nie wyszukiwanie (znalezisko Z4).
    const html = widokE4({
      playlista,
      numer: 12,
      utwor,
      skad: 'e2',
      wersje: [wersja],
      wybrana: kluczWersji(wersja),
      bladZapisu: opis,
    });
    expect(html).toContain('Spróbuj ponownie');
    expect(html).toMatch(/data-akcja="zapisz-zamiane"[^>]*>\s*Spróbuj ponownie/);
  });

  it('bez wybranej wersji zapis jest blokowany przed wysłaniem', async () => {
    const playlisty = await wczytane();
    const playlista = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(playlista, 12).utwor;

    const przedZapytania = atrapa.zapytania.length;
    await expect(zapiszZamiane({ playlista, utwor, adresWybranej: null }))
      .rejects.toBeInstanceOf(BladZablokowanegoZapisu);
    expect(atrapa.zapytania.length).toBe(przedZapytania);
  });

  it('utworu już nie ma na tej pozycji: zapis blokowany, nic nie leci do Spotify', async () => {
    const playlisty = await wczytane();
    const playlista = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(playlista, 12).utwor;
    // Ktoś zdjął utwór z playlisty, a wczytane dane jeszcze o tym nie wiedzą.
    playlista.pozycje = playlista.pozycje.filter((p) => p.numer !== 12);

    const przedZapytania = atrapa.zapytania.length;
    await expect(zapiszZamiane({ playlista, utwor, adresWybranej: 'spotify:track:x' }))
      .rejects.toBeInstanceOf(BladZablokowanegoZapisu);
    expect(atrapa.zapytania.length).toBe(przedZapytania);
  });

  it('numeryDoZamiany bierze wszystkie wystąpienia z tej playlisty, rosnąco', async () => {
    const playlisty = await wczytane();
    const podroze = playlistaPoNazwie(playlisty, 'Podróże');
    const numery = numeryZDanych('pl-podroze', 'droga-numer-siedem');
    const utwor = pozycja(podroze, numery[0]).utwor;

    expect(numeryDoZamiany(podroze, utwor)).toEqual(numery);
  });

  it('nanieszZamiane zostawia numery pozycji i resztę playlisty bez zmian (N2)', async () => {
    const playlisty = await wczytane();
    const playlista = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(playlista, 12).utwor;
    const wersja = await pierwszaWersja(utwor);
    const numeryPrzed = playlista.pozycje.map((p) => p.numer);
    const adresyPrzed = playlista.pozycje.map((p) => p.utwor?.adres ?? null);

    nanieszZamiane({ playlista, numery: [12], nowyUtwor: wersja, wersjaPlaylisty: 'v-nowa' });

    expect(playlista.pozycje.map((p) => p.numer)).toEqual(numeryPrzed);
    expect(pozycja(playlista, 12).utwor.adres).toBe(wersja.adres);
    expect(pozycja(playlista, 12).utwor.dostepny).toBe(true);
    expect(playlista.wersja).toBe('v-nowa');
    for (const [nr, adres] of adresyPrzed.entries()) {
      if (numeryPrzed[nr] === 12) continue;
      expect(playlista.pozycje[nr].utwor?.adres ?? null).toBe(adres);
    }
  });
});
