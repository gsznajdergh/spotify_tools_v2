/**
 * Karta F09 — Polubione utwory: kryteria F09-KA1…KA6.
 *
 * F09-KA7 sprawdza się ręcznie na prawdziwym koncie (karta, „Jak sprawdzić
 * ręcznie”), więc testu tu nie ma.
 *
 * Wszystkie liczby biorą się z danych startowych atrapy (`dane-startowe.js`),
 * nie z wartości wpisanych w test — tak każe docs/plan.md P9 i sekcja 8.
 * Dlatego np. „30 utworów” z F09-KA1 liczymy z `dane.polubione`, a przyrost
 * licznika (12 → 14) z liczby niedostępnych pozycji w Polubionych.
 *
 * Testy chodzą tą samą drogą co aplikacja: składanie listy dla E1 bierzemy
 * z `wczytajNaE1()` w `src/main.js`, a zapis z `src/spotify/biblioteka.js` —
 * tak jak robi to E4. Przeglądarki nie potrzebujemy: widoki zwracają HTML
 * jako tekst.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { wlaczAtrape } from '../src/atrapa/fetch.js';
import { daneStartowe } from '../src/atrapa/dane-startowe.js';
import { ustawToken, zapomnijToken } from '../src/spotify/zapytania.js';
import { licznikNiedostepnych, niedostepnePozycje } from '../src/spotify/dostepnosc.js';
import { wczytajWszystko } from '../src/spotify/playlisty.js';
import { szukajZamiennikow } from '../src/spotify/szukanie.js';
import {
  BladNieusunietegoUtworu,
  ID_POLUBIONYCH,
  NAZWA_POLUBIONYCH,
  czyPolubione,
  nanieszDodanieWersji,
  nanieszUsuniecieNiedostepnego,
  nanieszZamianeWPolubionych,
  usunNiedostepnyPoNieudanymUsunieciu,
  wczytajPolubione,
  zapiszZamianeWPolubionych,
} from '../src/spotify/biblioteka.js';
import { wczytajNaE1 } from '../src/main.js';
import { widokE1, liczbaUtworow } from '../src/widoki/e1.js';
import { widokE2 } from '../src/widoki/e2.js';
import { widokE3, wierszeNiedostepnych } from '../src/widoki/e3.js';
import {
  INFORMACJA_POLUBIONE,
  KOMUNIKAT_NIEUSUNIETY_UTWOR,
  KOMUNIKAT_PLAYLISTA_ZMIENIONA,
  kluczWersji,
  widokE4,
} from '../src/widoki/e4.js';
import { KOMUNIKAT_WERSJA_JUZ_POLUBIONA } from '../src/widoki/sesja.js';

const TOKEN = 'atrapa-token-dostepu';
const KONTO = { kraj: 'PL' };
const BEZ_ZWLOKI = async () => {};

let atrapa;
let dane;

function wlacz(uzytkownik = 'uzytkownik-a', wlasneDane = daneStartowe()) {
  dane = wlasneDane;
  atrapa = wlaczAtrape({ uzytkownik, dane });
  ustawToken(TOKEN);
  return dane;
}

beforeEach(() => {
  wlacz();
});

afterEach(() => {
  atrapa?.wylacz?.();
  zapomnijToken();
});

// --- liczby liczone z danych startowych, nie wpisane w test (P9) ------------

/** Ile utworów ma to konto w Polubionych według danych startowych. */
function ilePolubionych(uzytkownik = 'uzytkownik-a') {
  return (dane.polubione[uzytkownik] ?? []).length;
}

/** Ile z nich jest niedostępnych — to tyle rośnie licznik po karcie F09. */
function ileNiedostepnychWPolubionych(uzytkownik = 'uzytkownik-a') {
  return (dane.polubione[uzytkownik] ?? [])
    .filter((p) => p.track?.is_playable === false).length;
}

/** Pozycja (numer od 1) niedostępnego utworu o podanym tytule. */
function numerNiedostepnego(polubione, tytul) {
  return polubione.pozycje.find((p) => p.utwor?.tytul === tytul && p.utwor?.dostepny === false)?.numer ?? null;
}

/** Stan Polubionych po stronie atrapy: lista adresów w kolejności. */
async function adresyWSpotify() {
  const swieze = await wczytajPolubione({ konto: KONTO, odczekaj: BEZ_ZWLOKI });
  return swieze.pozycje.map((p) => p.utwor?.adres ?? null);
}

/**
 * Jedna zamiana w Polubionych, tak jak robi to E4: wyszukanie wersji, zapis,
 * naniesienie wyniku na wczytane dane.
 *
 * @param {number} numer — pozycja niedostępnego utworu w Polubionych
 * @param {Function} wybierz — która z zaproponowanych wersji; domyślnie pierwsza
 */
async function zamien(polubione, numer, wybierz = (wersje) => wersje[0]) {
  const utwor = polubione.pozycje.find((p) => p.numer === numer).utwor;
  const { wersje } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj: BEZ_ZWLOKI });
  const wersja = wybierz(wersje);
  const przed = await adresyWSpotify();

  const wynik = await zapiszZamianeWPolubionych({
    utwor, adresWybranej: kluczWersji(wersja), odczekaj: BEZ_ZWLOKI,
  });
  nanieszZamianeWPolubionych({ polubione, utwor, nowyUtwor: wersja, juzBylo: wynik.juzBylo });

  return { utwor, wersja, wersje, przed, po: await adresyWSpotify(), wynik };
}

// ---------------------------------------------------------------------------

describe('F09-KA1 · kafelek Polubionych na E1 i ich udział w liczniku', () => {
  it('Polubione są pierwszym elementem listy E1, z liczbą utworów z danych', async () => {
    const { playlisty, polubione } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });

    expect(czyPolubione(playlisty[0])).toBe(true);
    expect(playlisty[0].id).toBe(ID_POLUBIONYCH);
    expect(playlisty[0].nazwa).toBe(NAZWA_POLUBIONYCH);
    expect(polubione.liczbaUtworow).toBe(ilePolubionych());
  });

  it('kafelek pokazuje „Polubione utwory” i liczbę utworów w poprawnej odmianie', async () => {
    const { playlisty, licznik } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });
    const html = widokE1({ playlisty, licznik });

    expect(html).toContain(NAZWA_POLUBIONYCH);
    expect(html).toContain(liczbaUtworow(ilePolubionych()));
    // Pierwszy kafelek na liście to Polubione (karta F09 punkt 1).
    const kolejnosc = [...html.matchAll(/data-playlista="([^"]+)"/g)].map((m) => m[1]);
    expect(kolejnosc[0]).toBe(ID_POLUBIONYCH);
  });

  it('licznik rośnie o liczbę niedostępnych w Polubionych (12 → 14 na danych z DEC-19)', async () => {
    const tylkoPlaylisty = await wczytajWszystko({ odczekaj: BEZ_ZWLOKI });
    const { licznik } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });

    expect(licznik).toBe(tylkoPlaylisty.licznik + ileNiedostepnychWPolubionych());
    // Wartość z karty, policzona z danych startowych — nie wpisana na sztywno.
    expect(ileNiedostepnychWPolubionych()).toBe(2);
    expect(licznik).toBe(14);
  });

  it('kafelek Polubionych pokazuje liczbę niedostępnych, tak jak playlisty (DEC-23)', async () => {
    const { playlisty, licznik } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });
    const html = widokE1({ playlisty, licznik });

    // Kafelki sumują się do licznika — tą samą funkcją co pasek akcji, więc
    // reguła o plikach lokalnych i podcastach (A8) ma jedno miejsce.
    const suma = playlisty.reduce((ile, p) => ile + niedostepnePozycje(p).length, 0);
    expect(suma).toBe(licznik);
    expect(html).toContain('niedostępne utwory');
  });
});

describe('F09-KA2 · zamiana w Polubionych: nowa wersja na górze (A17, wyjątek od N2)', () => {
  it('wybrana wersja staje na pozycji 1, niedostępnej nie ma, liczba bez zmian', async () => {
    const { polubione } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });
    const numer = numerNiedostepnego(polubione, 'Szklany tramwaj');
    const ile = ilePolubionych();

    // Wersja z 2022 jest już polubiona (A19) — bierzemy inną, żeby sprawdzić
    // zwykłą drogę zamiany.
    const juzNaLiscie = await adresyWSpotify();
    const { utwor, wersja, przed, po } = await zamien(
      polubione, numer, (wersje) => wersje.find((w) => !juzNaLiscie.includes(w.adres)),
    );

    expect(po[0]).toBe(wersja.adres);
    expect(po).not.toContain(utwor.adres);
    expect(po).toHaveLength(ile);
    expect(przed).toHaveLength(ile);
  });

  it('kolejność pozostałych utworów zostaje bez zmian', async () => {
    const { polubione } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });
    const numer = numerNiedostepnego(polubione, 'Szklany tramwaj');

    const juzNaLiscie = await adresyWSpotify();
    const { utwor, wersja, przed, po } = await zamien(
      polubione, numer, (wersje) => wersje.find((w) => !juzNaLiscie.includes(w.adres)),
    );

    const pozostalePrzed = przed.filter((a) => a !== utwor.adres);
    const pozostalePo = po.filter((a) => a !== wersja.adres);
    expect(pozostalePo).toEqual(pozostalePrzed);
  });

  it('wczytane dane pokazują to samo co Spotify: wersja na 1, numery przeliczone', async () => {
    const { polubione } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });
    const numer = numerNiedostepnego(polubione, 'Mapa z pamięci');

    const { wersja, po } = await zamien(polubione, numer);

    expect(polubione.pozycje[0].utwor.adres).toBe(wersja.adres);
    expect(polubione.pozycje.map((p) => p.utwor?.adres)).toEqual(po);
    expect(polubione.pozycje.map((p) => p.numer))
      .toEqual(po.map((_, nr) => nr + 1));
  });

  it('licznik maleje dokładnie o 1 (N4)', async () => {
    const { playlisty, polubione, licznik } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });
    const numer = numerNiedostepnego(polubione, 'Mapa z pamięci');

    await zamien(polubione, numer);

    expect(licznikNiedostepnych(playlisty)).toBe(licznik - 1);
  });
});

describe('F09-KA3 · nieudane dodanie: niedostępny zostaje, licznik bez zmian (N2a)', () => {
  it('po błędzie dodania w Polubionych nic się nie zmienia', async () => {
    const { playlisty, polubione, licznik } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });
    const numer = numerNiedostepnego(polubione, 'Mapa z pamięci');
    const przed = await adresyWSpotify();

    // Oblewamy tylko dodanie (`PUT`), nie usuwanie — po to atrapa dostała
    // w karcie F09 filtr po metodzie.
    atrapa.scenariusz('blad-zapisu', { razy: 1, sciezka: '/v1/me/library', metoda: 'PUT' });

    let bylBlad = false;
    try {
      await zamien(polubione, numer);
    } catch {
      bylBlad = true;
    }

    expect(bylBlad).toBe(true);
    expect(await adresyWSpotify()).toEqual(przed);
    expect(licznikNiedostepnych(playlisty)).toBe(licznik);
  });

  it('użytkownik widzi komunikat o błędzie zapisu', async () => {
    const html = widokE4({
      playlista: { id: ID_POLUBIONYCH, nazwa: NAZWA_POLUBIONYCH, rodzaj: 'polubione', mozliwaEdycja: true },
      numer: 7,
      utwor: { tytul: 'Szklany tramwaj', wykonawcy: ['Hania Perz'], adres: 'spotify:track:tr-nd-12' },
      wersje: [{ tytul: 'Szklany tramwaj', wykonawcy: ['Hania Perz'], album: 'Perz na żywo', rok: 2018, adres: 'spotify:track:tr-nd-12-w2' }],
      wybrana: 'spotify:track:tr-nd-12-w2',
      bladZapisu: { komunikat: 'Nie udało się zapisać zmiany. Playlista jest bez zmian. Spróbuj ponownie.', wariant: 'blad' },
    });

    expect(html).toContain('komunikat--blad');
    expect(html).toContain('Nie udało się zapisać zmiany');
  });
});

describe('F09-KA4 · udane dodanie, nieudane usunięcie — stan z A18', () => {
  it('zapis zgłasza osobny błąd i podaje adres do usunięcia', async () => {
    const { polubione } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });
    const numer = numerNiedostepnego(polubione, 'Mapa z pamięci');
    const utwor = polubione.pozycje.find((p) => p.numer === numer).utwor;
    const { wersje } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj: BEZ_ZWLOKI });

    atrapa.scenariusz('blad-zapisu', { razy: 1, sciezka: '/v1/me/library', metoda: 'DELETE' });

    let powod = null;
    try {
      await zapiszZamianeWPolubionych({
        utwor, adresWybranej: wersje[0].adres, odczekaj: BEZ_ZWLOKI,
      });
    } catch (e) {
      powod = e;
    }

    expect(powod instanceof BladNieusunietegoUtworu).toBe(true);
    expect(powod.adresDoUsuniecia).toBe(utwor.adres);
    // W Spotify stoją teraz OBA utwory — nowa wersja na górze, stary na swoim.
    const wSpotify = await adresyWSpotify();
    expect(wSpotify[0]).toBe(wersje[0].adres);
    expect(wSpotify).toContain(utwor.adres);
  });

  it('licznik nie maleje, dopóki niedostępny utwór nie zostanie usunięty', async () => {
    const { playlisty, polubione, licznik } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });
    const numer = numerNiedostepnego(polubione, 'Mapa z pamięci');
    const utwor = polubione.pozycje.find((p) => p.numer === numer).utwor;
    const { wersje } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj: BEZ_ZWLOKI });

    atrapa.scenariusz('blad-zapisu', { razy: 1, sciezka: '/v1/me/library', metoda: 'DELETE' });
    try {
      await zapiszZamianeWPolubionych({ utwor, adresWybranej: wersje[0].adres, odczekaj: BEZ_ZWLOKI });
    } catch {
      // stan z A18 — tak jak robi to E4
      nanieszDodanieWersji({ polubione, nowyUtwor: wersje[0] });
    }

    expect(licznikNiedostepnych(playlisty)).toBe(licznik);

    // Ponowienie usuwa TYLKO niedostępną wersję.
    await usunNiedostepnyPoNieudanymUsunieciu(utwor.adres, { odczekaj: BEZ_ZWLOKI });
    nanieszUsuniecieNiedostepnego({ polubione, utwor });

    expect(licznikNiedostepnych(playlisty)).toBe(licznik - 1);
  });

  it('ponowienie wysyła samo usunięcie — nie dodaje wersji drugi raz', async () => {
    const { polubione } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });
    const numer = numerNiedostepnego(polubione, 'Mapa z pamięci');
    const utwor = polubione.pozycje.find((p) => p.numer === numer).utwor;
    const { wersje } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj: BEZ_ZWLOKI });

    atrapa.scenariusz('blad-zapisu', { razy: 1, sciezka: '/v1/me/library', metoda: 'DELETE' });
    try {
      await zapiszZamianeWPolubionych({ utwor, adresWybranej: wersje[0].adres, odczekaj: BEZ_ZWLOKI });
    } catch { /* stan z A18 */ }

    const zapisyPrzed = atrapa.zapisy.length;
    await usunNiedostepnyPoNieudanymUsunieciu(utwor.adres, { odczekaj: BEZ_ZWLOKI });
    const nowe = atrapa.zapisy.slice(zapisyPrzed);

    expect(nowe).toHaveLength(1);
    expect(nowe[0].metoda).toBe('DELETE');
    // Nowa wersja występuje w Polubionych dokładnie raz.
    const wSpotify = await adresyWSpotify();
    expect(wSpotify.filter((a) => a === wersje[0].adres)).toHaveLength(1);
    expect(wSpotify).not.toContain(utwor.adres);
  });

  it('komunikat z A18 ma tekst z założenia i przycisk usuwający starą wersję', () => {
    const html = widokE4({
      playlista: { id: ID_POLUBIONYCH, nazwa: NAZWA_POLUBIONYCH, rodzaj: 'polubione', mozliwaEdycja: true },
      numer: 19,
      utwor: { tytul: 'Mapa z pamięci', wykonawcy: ['Borys Klon'], adres: 'spotify:track:tr-nd-13' },
      wersje: [{ tytul: 'Mapa z pamięci', wykonawcy: ['Borys Klon'], album: 'Klon (remaster)', rok: 2021, adres: 'spotify:track:tr-nd-13-w1' }],
      wybrana: 'spotify:track:tr-nd-13-w1',
      bladZapisu: {
        komunikat: KOMUNIKAT_NIEUSUNIETY_UTWOR,
        wariant: 'blad',
        akcja: 'usun-niedostepny',
        etykieta: 'Usuń starą wersję',
      },
    });

    expect(html).toContain('Nowa wersja została dodana, ale nie udało się usunąć starej. Spróbuj ponownie.');
    expect(html).toContain('data-akcja="usun-niedostepny"');
    expect(html).toContain('Usuń starą wersję');
  });
});

describe('F09-KA5 · wybrana wersja już jest w Polubionych (A19)', () => {
  it('aplikacja tylko usuwa niedostępną, wersja nie występuje dwa razy', async () => {
    const { polubione } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });
    const numer = numerNiedostepnego(polubione, 'Szklany tramwaj');
    const przed = await adresyWSpotify();

    // Wersja już polubiona to ta, której adres stoi już na liście.
    const { utwor, wersja, wynik, po } = await zamien(
      polubione, numer, (wersje) => wersje.find((w) => przed.includes(w.adres)),
    );

    expect(wersja).toBeDefined();
    expect(wynik.juzBylo).toBe(true);
    expect(po).not.toContain(utwor.adres);
    expect(po.filter((a) => a === wersja.adres)).toHaveLength(1);
    // Jeden utwór zniknął, żaden nie doszedł.
    expect(po).toHaveLength(przed.length - 1);
  });

  it('nie wysyłamy dodania, tylko usunięcie', async () => {
    const { polubione } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });
    const numer = numerNiedostepnego(polubione, 'Szklany tramwaj');
    const przed = await adresyWSpotify();
    const zapisyPrzed = atrapa.zapisy.length;

    await zamien(polubione, numer, (wersje) => wersje.find((w) => przed.includes(w.adres)));

    const nowe = atrapa.zapisy.slice(zapisyPrzed);
    expect(nowe.map((z) => z.metoda)).toEqual(['DELETE']);
  });

  it('użytkownik widzi komunikat z A19', async () => {
    expect(KOMUNIKAT_WERSJA_JUZ_POLUBIONA)
      .toBe('Ta wersja była już w Polubionych — usunięto tylko niedostępną.');
  });
});

describe('F09-KA6 · konto bez Polubionych utworów', () => {
  it('kafelek pokazuje „0 utworów” i nie jest linkiem do E2', async () => {
    atrapa.wylacz();
    const puste = daneStartowe();
    puste.polubione['uzytkownik-a'] = [];
    wlacz('uzytkownik-a', puste);

    const { playlisty, polubione } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });
    expect(polubione.liczbaUtworow).toBe(0);

    const html = widokE1({ playlisty, licznik: 0 });
    expect(html).toContain(liczbaUtworow(0));
    expect(html).toContain('0 utworów');
    expect(html).not.toContain(`href="#playlista/${ID_POLUBIONYCH}"`);
  });

  it('pozostałe kafelki nadal są linkami', async () => {
    atrapa.wylacz();
    const puste = daneStartowe();
    puste.polubione['uzytkownik-a'] = [];
    wlacz('uzytkownik-a', puste);

    const { playlisty } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });
    const html = widokE1({ playlisty, licznik: 0 });
    expect(html).toContain('href="#playlista/pl-poranek"');
  });
});

describe('F09 · E2 i E3 pokazują Polubione jak playlistę (punkty 2–3)', () => {
  it('E2 pokazuje Polubione od najnowszego polubienia, z „Zamień” przy niedostępnych', async () => {
    const { polubione } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });

    // Kolejność: daty polubienia malejąco — tak oddaje je Spotify (A17).
    const daty = (dane.polubione['uzytkownik-a'] ?? []).map((p) => p.added_at);
    const posortowane = [...daty].sort().reverse();
    expect(daty).toEqual(posortowane);

    const html = widokE2({ playlista: polubione });
    expect(html).toContain(NAZWA_POLUBIONYCH);
    expect(html).toContain('Niedostępny');
    expect(html).toContain(`data-akcja="zamien" data-playlista="${ID_POLUBIONYCH}"`);
  });

  it('E3 pokazuje niedostępne Polubione z playlistą „Polubione utwory”', async () => {
    const { playlisty } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });
    const wiersze = wierszeNiedostepnych(playlisty);

    const zPolubionych = wiersze.filter((w) => w.playlistaId === ID_POLUBIONYCH);
    expect(zPolubionych).toHaveLength(ileNiedostepnychWPolubionych());
    expect(zPolubionych.every((w) => w.playlistaNazwa === NAZWA_POLUBIONYCH)).toBe(true);

    const html = widokE3({ playlisty });
    expect(html).toContain(NAZWA_POLUBIONYCH);
  });
});

describe('F09 · informacja z A17 na E4 (punkt 4)', () => {
  const ekranPolubionych = (dodatki = {}) => widokE4({
    playlista: { id: ID_POLUBIONYCH, nazwa: NAZWA_POLUBIONYCH, rodzaj: 'polubione', mozliwaEdycja: true },
    numer: 7,
    utwor: { tytul: 'Szklany tramwaj', wykonawcy: ['Hania Perz'], adres: 'spotify:track:tr-nd-12' },
    wersje: [{ tytul: 'Szklany tramwaj', wykonawcy: ['Hania Perz'], album: 'Perz na żywo', rok: 2018, adres: 'spotify:track:tr-nd-12-w2' }],
    ...dodatki,
  });

  it('E4 dla Polubionych pokazuje informację przed zapisem', () => {
    const html = ekranPolubionych();
    expect(html).toContain('W Polubionych utworach nowa wersja pojawi się na górze listy.');
    expect(INFORMACJA_POLUBIONE).toBe('W Polubionych utworach nowa wersja pojawi się na górze listy.');
    expect(html).toContain('komunikat--informacja');
  });

  it('informacja zostaje na ekranie po nieudanym zapisie', () => {
    const html = ekranPolubionych({
      wybrana: 'spotify:track:tr-nd-12-w2',
      bladZapisu: { komunikat: KOMUNIKAT_NIEUSUNIETY_UTWOR, wariant: 'blad', akcja: 'usun-niedostepny' },
    });
    expect(html).toContain(INFORMACJA_POLUBIONE);
    expect(html).toContain(KOMUNIKAT_NIEUSUNIETY_UTWOR);
  });

  it('E4 zwykłej playlisty tej informacji nie pokazuje', async () => {
    const { playlisty } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });
    const poranek = playlisty.find((p) => p.id === 'pl-poranek');
    const pozycja = poranek.pozycje.find((p) => p.utwor?.dostepny === false);

    const html = widokE4({
      playlista: poranek, numer: pozycja.numer, utwor: pozycja.utwor, wersje: [],
    });
    expect(html).not.toContain(INFORMACJA_POLUBIONE);
  });
});

describe('F09 · przypadki brzegowe z karty', () => {
  it('niedostępnego utworu nie ma już w Polubionych: nic nie dodajemy (odpowiednik A5)', async () => {
    const { polubione } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });
    const numer = numerNiedostepnego(polubione, 'Mapa z pamięci');
    const utwor = polubione.pozycje.find((p) => p.numer === numer).utwor;
    const { wersje } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj: BEZ_ZWLOKI });

    // Ktoś usunął ten utwór z Polubionych w Spotify w międzyczasie.
    dane.polubione['uzytkownik-a'] = dane.polubione['uzytkownik-a']
      .filter((p) => p.track?.uri !== utwor.adres);
    const przed = await adresyWSpotify();
    const zapisyPrzed = atrapa.zapisy.length;

    let bylBlad = false;
    try {
      await zapiszZamianeWPolubionych({ utwor, adresWybranej: wersje[0].adres, odczekaj: BEZ_ZWLOKI });
    } catch {
      bylBlad = true;
    }

    expect(bylBlad).toBe(true);
    // Ani jednego zapytania zmieniającego dane — nic nie dodaliśmy.
    expect(atrapa.zapisy).toHaveLength(zapisyPrzed);
    expect(await adresyWSpotify()).toEqual(przed);
    // Komunikat jest ten sam co w F06-KA4.
    expect(KOMUNIKAT_PLAYLISTA_ZMIENIONA).toContain('zmieniła się w międzyczasie');
  });

  it('podwójne kliknięcie „Zapisz” daje jedną zamianę (jak F06-KA5)', async () => {
    const { polubione } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });
    const numer = numerNiedostepnego(polubione, 'Mapa z pamięci');
    const utwor = polubione.pozycje.find((p) => p.numer === numer).utwor;
    const { wersje } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj: BEZ_ZWLOKI });
    const zapisyPrzed = atrapa.zapisy.length;

    const [a, b] = await Promise.all([
      zapiszZamianeWPolubionych({ utwor, adresWybranej: wersje[0].adres, odczekaj: BEZ_ZWLOKI }),
      zapiszZamianeWPolubionych({ utwor, adresWybranej: wersje[0].adres, odczekaj: BEZ_ZWLOKI }),
    ]);

    expect(a).toEqual(b);
    // Jedno dodanie i jedno usunięcie, nie po dwa.
    expect(atrapa.zapisy.slice(zapisyPrzed).map((z) => z.metoda)).toEqual(['PUT', 'DELETE']);
  });

  it('duża liczba Polubionych: stronicowanie po 50 jak w F02', async () => {
    atrapa.wylacz();
    const duze = daneStartowe();
    const wzor = duze.polubione['uzytkownik-a'][0];
    duze.polubione['uzytkownik-a'] = Array.from({ length: 120 }, (_, nr) => ({
      ...wzor,
      track: { ...wzor.track, id: `tr-duze-${nr}`, uri: `spotify:track:tr-duze-${nr}` },
    }));
    wlacz('uzytkownik-a', duze);

    const polubione = await wczytajPolubione({ konto: KONTO, odczekaj: BEZ_ZWLOKI });
    expect(polubione.pozycje).toHaveLength(120);

    const strony = atrapa.zapytania.filter((z) => z.sciezka === '/v1/me/tracks');
    expect(strony).toHaveLength(Math.ceil(120 / 50));
    expect(strony.every((z) => Number(z.parametry.limit) === 50)).toBe(true);
    // `market` jest w każdym zapytaniu — bez niego nie ma `is_playable` (D3).
    expect(strony.every((z) => z.parametry.market === 'PL')).toBe(true);
  });

  it('konto bez niedostępnych w Polubionych nie zmienia licznika', async () => {
    atrapa.wylacz();
    wlacz('uzytkownik-b');

    const tylkoPlaylisty = await wczytajWszystko({ odczekaj: BEZ_ZWLOKI });
    const { licznik } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });

    expect(ileNiedostepnychWPolubionych('uzytkownik-b')).toBe(0);
    expect(licznik).toBe(tylkoPlaylisty.licznik);
  });
});

describe('F09 · ochrona danych (P0, N3)', () => {
  it('zapis i odczyt Polubionych nie wychodzą poza Spotify', async () => {
    const { polubione } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });
    const numer = numerNiedostepnego(polubione, 'Mapa z pamięci');
    await zamien(polubione, numer);

    expect(atrapa.odrzuconeAdresy).toHaveLength(0);
    expect(atrapa.bezTokenu).toHaveLength(0);
  });

  it('adresy Polubionych idą tylko na punkty biblioteki Spotify', async () => {
    const { polubione } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });
    const numer = numerNiedostepnego(polubione, 'Mapa z pamięci');
    await zamien(polubione, numer);

    const sciezkiZapisu = [...new Set(atrapa.zapisy.map((z) => z.sciezka))];
    expect(sciezkiZapisu).toEqual(['/v1/me/library']);
  });
});
