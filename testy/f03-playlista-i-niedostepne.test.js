/**
 * Karta F03 — playlista (E2) i lista utworów niedostępnych (E3).
 *
 * Kryteria akceptacji w tym pliku: F03-KA1 … F03-KA8.
 *
 * Liczby nie są wpisane w test: pozycje niedostępne i liczbę wierszy E3
 * wyliczamy z surowych danych startowych atrapy, regułą napisaną tutaj osobno
 * od kodu aplikacji (docs/plan.md, sekcja 6 i P9). Gdyby test wołał
 * `niedostepnePozycje()` z `dostepnosc.js`, sprawdzałby sam siebie.
 *
 * Wszystko idzie przez atrapę Spotify; żadne zapytanie nie wychodzi poza nią
 * (F00-KA4, N3).
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { wlaczAtrape } from '../src/atrapa/fetch.js';
import { daneStartowe } from '../src/atrapa/dane-startowe.js';
import { ustawToken, zapomnijToken } from '../src/spotify/zapytania.js';
import { wczytajWszystko } from '../src/spotify/playlisty.js';
import { widokE1 } from '../src/widoki/e1.js';
import { widokE2, KOMUNIKAT_CUDZA, KOMUNIKAT_BRAK } from '../src/widoki/e2.js';
import { widokE3, wierszeNiedostepnych, opisWystapien, KOMUNIKAT_PUSTO } from '../src/widoki/e3.js';
import { widokE4 } from '../src/widoki/e4.js';
import { LOGO_SPOTIFY } from '../src/widoki/sesja.js';

const TOKEN = 'atrapa-token-dostepu';

/** Minimalna szerokość logo Spotify z wytycznych (F03-KA8). */
const MINIMALNA_SZEROKOSC_LOGO = 70;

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

/** Playlisty z pozycjami, dokładnie tak jak widzi je E1 (tylko do edycji). */
async function wczytane() {
  const wynik = await wczytajWszystko({ odczekaj: async () => {} });
  return wynik.playlisty;
}

function playlistaPoNazwie(playlisty, nazwa) {
  return playlisty.find((p) => p.nazwa === nazwa);
}

/**
 * Numery niedostępnych pozycji policzone z surowych danych atrapy — reguła
 * z karty F02 („Dane”): zwykły utwór (nie plik lokalny, nie podcast — A8)
 * z `is_playable` równym `false` (D4).
 */
function oczekiwaneNumery(nazwaPlaylisty) {
  const playlista = dane.playlisty.find((p) => p.name === nazwaPlaylisty);
  const numery = [];
  playlista._pozycje.forEach((pozycja, indeks) => {
    if (pozycja.is_local === true) return;
    if (pozycja.track?.type === 'episode') return;
    if (pozycja.track?.is_playable === false) numery.push(indeks + 1);
  });
  return numery;
}

/** Ścieżka nawigacji jako czysty tekst, np. „Playlisty › Poranek”. */
function sciezkaTekstem(html) {
  const nav = html.match(/<nav[\s\S]*?<\/nav>/)?.[0] ?? '';
  return nav
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Wiersz E2 o danym numerze pozycji. */
function wierszE2(html, numer) {
  return html.match(new RegExp(`<li class="wiersz[^"]*" data-numer="${numer}">[\\s\\S]*?</li>`))?.[0] ?? '';
}

describe('F03 · E2 — playlista z zaznaczonymi utworami niedostępnymi', () => {
  it('F03-KA1: na „Poranku” pozycje z danych startowych są niedostępne z „Zamień”, reszta zwykła', async () => {
    const playlisty = await wczytane();
    const poranek = playlistaPoNazwie(playlisty, 'Poranek');
    const html = widokE2({ playlista: poranek });

    const numery = oczekiwaneNumery('Poranek');
    expect(numery).toEqual([4, 12, 20]);

    // Dokładnie te pozycje mają etykietę i „Zamień”.
    const zZamien = [...html.matchAll(/data-akcja="zamien"[^>]*data-numer="(\d+)"/g)].map((m) => Number(m[1]));
    expect(zZamien).toEqual(numery);
    expect((html.match(/wiersz--niedostepny/g) ?? [])).toHaveLength(numery.length);
    expect((html.match(/znacznik--niedostepny/g) ?? [])).toHaveLength(numery.length);

    // Pozostałe wiersze są zwykłe: wszystkich pozycji tyle, ile na playliście.
    const wszystkie = poranek.pozycje.length;
    expect((html.match(/<li class="wiersz/g) ?? [])).toHaveLength(wszystkie);
    expect(wszystkie - numery.length).toBe(22);

    // Metadane z karty: numer, tytuł, wykonawca, album, rok.
    const pierwszy = poranek.pozycje[0].utwor;
    const wiersz = wierszE2(html, 1);
    expect(wiersz).toContain(pierwszy.tytul);
    expect(wiersz).toContain(pierwszy.wykonawcy[0]);
    expect(wiersz).toContain(pierwszy.album);
    expect(wiersz).toContain(String(pierwszy.rok));
  });

  it('F03-KA2: cudza playlista ma dopisek z A2 i nie pokazuje utworów', () => {
    const html = widokE2({
      playlista: { id: 'pl-obca', nazwa: 'Obca', mozliwaEdycja: false, pozycje: [] },
    });
    expect(html).toContain(KOMUNIKAT_CUDZA);
    expect(html).not.toContain('data-akcja="zamien"');
    expect(html).not.toContain('<li class="wiersz');
  });

  it('F03-KA3: „Zamień” prowadzi na E4 ze ścieżką „Playlisty › Poranek › Wybierz zamiennik”', async () => {
    const playlisty = await wczytane();
    const poranek = playlistaPoNazwie(playlisty, 'Poranek');

    // Przycisk niesie wszystko, czego potrzebuje adres E4.
    const html = widokE2({ playlista: poranek });
    const przycisk = html.match(/<button[^>]*data-akcja="zamien"[^>]*data-numer="12"[^>]*>/)?.[0] ?? '';
    expect(przycisk).toContain(`data-playlista="${poranek.id}"`);
    expect(przycisk).toContain('data-skad="e2"');

    expect(sciezkaTekstem(widokE4({ playlista: poranek, numer: 12, skad: 'e2' })))
      .toBe('Playlisty › Poranek › Wybierz zamiennik');
  });

  it('F03-KA7: pusta playlista pokazuje „Ta playlista jest pusta.”', () => {
    const html = widokE2({ playlista: { id: 'pl-pusta', nazwa: 'Pusta', mozliwaEdycja: true, pozycje: [] } });
    expect(html).toContain('Ta playlista jest pusta.');
  });

  it('A8: plik lokalny jest zwykłym wierszem bez „Zamień”', async () => {
    const playlisty = await wczytane();
    const skupienie = playlistaPoNazwie(playlisty, 'Skupienie');
    const html = widokE2({ playlista: skupienie });

    const wiersz = wierszE2(html, 13);
    expect(wiersz).not.toBe('');
    expect(wiersz).not.toContain('wiersz--niedostepny');
    expect(wiersz).not.toContain('data-akcja="zamien"');
    expect(oczekiwaneNumery('Skupienie')).not.toContain(13);
  });

  it('W2: ścieżka na E2 ma klikalny poziom „Playlisty”', async () => {
    const playlisty = await wczytane();
    const html = widokE2({ playlista: playlistaPoNazwie(playlisty, 'Poranek') });
    expect(html).toContain('<a class="sciezka__poziom" href="#playlisty"');
    expect(sciezkaTekstem(html)).toBe('Playlisty › Poranek');
  });

  it('adres wskazujący playlistę, której nie ma, kończy się komunikatem', () => {
    expect(widokE2({ playlista: null })).toContain(KOMUNIKAT_BRAK);
  });

  it('nazwa playlisty i tytuł utworu nie wstrzykują HTML', () => {
    const html = widokE2({
      playlista: {
        id: 'pl-x',
        nazwa: '<script>',
        mozliwaEdycja: true,
        pozycje: [{ numer: 1, rodzaj: 'utwor', utwor: { tytul: '<img src=x>', wykonawcy: ['A&B'], album: '', rok: null, dostepny: true } }],
      },
    });
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<img src=x>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('A&amp;B');
  });
});

describe('F03 · E3 — wszystkie utwory niedostępne', () => {
  it('F03-KA4: wiersze E3 to pozycje bez powtórzeń, a Podróże mają dopisek o dwóch wystąpieniach', async () => {
    const playlisty = await wczytane();
    const wiersze = wierszeNiedostepnych(playlisty);

    // Oczekiwania z surowych danych: ile pozycji, ile wierszy po scaleniu.
    const nazwy = playlisty.map((p) => p.nazwa);
    const pozycjiRazem = nazwy.reduce((suma, nazwa) => suma + oczekiwaneNumery(nazwa).length, 0);
    const powtorzone = nazwy.reduce((suma, nazwa) => {
      const playlista = dane.playlisty.find((p) => p.name === nazwa);
      const adresy = oczekiwaneNumery(nazwa).map((numer) => playlista._pozycje[numer - 1].track.uri);
      return suma + (adresy.length - new Set(adresy).size);
    }, 0);

    expect(pozycjiRazem).toBe(12);
    expect(wiersze).toHaveLength(pozycjiRazem - powtorzone);
    expect(wiersze).toHaveLength(11);

    const podroze = wiersze.find((w) => w.playlistaNazwa === 'Podróże');
    expect(podroze.numery).toEqual([15, 25]);
    expect(opisWystapien(podroze.numery)).toBe('2 wystąpienia (pozycje 15 i 25)');
    expect(widokE3({ playlisty })).toContain('2 wystąpienia (pozycje 15 i 25)');

    // Kolejność: playlisty jak na E1, w playliście rosnąco po numerze pozycji.
    const kolejnoscPlaylist = wiersze.map((w) => w.playlistaNazwa);
    expect(kolejnoscPlaylist).toEqual([...kolejnoscPlaylist].sort(
      (a, b) => nazwy.indexOf(a) - nazwy.indexOf(b),
    ));
    for (const nazwa of nazwy) {
      const numery = wiersze.filter((w) => w.playlistaNazwa === nazwa).map((w) => w.numery[0]);
      expect(numery).toEqual([...numery].sort((a, b) => a - b));
    }
  });

  it('F03-KA5: bez niedostępnych utworów E3 pokazuje komunikat i „Wróć do playlist”', () => {
    const html = widokE3({ playlisty: [{ id: 'pl-ok', nazwa: 'Wszystko gra', mozliwaEdycja: true, pozycje: [] }] });
    expect(html).toContain(KOMUNIKAT_PUSTO);
    expect(html).toContain('Wróć do playlist');
    expect(html).toContain('href="#playlisty"');
  });

  it('F03-KA6: wiersz E3 jest przyciskiem (Enter działa) i prowadzi na E4 ze ścieżką przez „Utwory niedostępne”', async () => {
    const playlisty = await wczytane();
    const html = widokE3({ playlisty });

    // Przycisk, a nie div z obsługą klawiatury: Tab i Enter działają same.
    const przyciski = html.match(/<button[^>]*class="wiersz-nd wiersz-nd--klikalny"[^>]*>/g) ?? [];
    expect(przyciski).toHaveLength(wierszeNiedostepnych(playlisty).length);
    expect(przyciski[0]).toContain('type="button"');
    expect(przyciski[0]).toContain('data-skad="e3"');

    const poranek = playlistaPoNazwie(playlisty, 'Poranek');
    expect(sciezkaTekstem(widokE4({ playlista: poranek, numer: 4, skad: 'e3' })))
      .toBe('Playlisty › Utwory niedostępne › Wybierz zamiennik');
  });

  it('wiersz E3 pokazuje tytuł, wykonawcę, playlistę i numer pozycji', async () => {
    const playlisty = await wczytane();
    const wiersze = wierszeNiedostepnych(playlisty);
    const html = widokE3({ playlisty });

    for (const wiersz of wiersze.slice(0, 3)) {
      expect(html).toContain(wiersz.tytul);
      expect(html).toContain(wiersz.wykonawca);
      expect(html).toContain(wiersz.playlistaNazwa);
    }
  });

  it('A7, DEC-20: ten sam utwór na dwóch playlistach to dwa osobne wiersze', () => {
    const utwor = { id: 'tr-1', adres: 'spotify:track:tr-1', tytul: 'Ten sam', wykonawcy: ['X'], album: 'A', rok: 2020, dostepny: false };
    const wiersze = wierszeNiedostepnych([
      { id: 'pl-1', nazwa: 'Pierwsza', mozliwaEdycja: true, pozycje: [{ numer: 3, rodzaj: 'utwor', utwor }] },
      { id: 'pl-2', nazwa: 'Druga', mozliwaEdycja: true, pozycje: [{ numer: 9, rodzaj: 'utwor', utwor }] },
    ]);
    expect(wiersze).toHaveLength(2);
    expect(wiersze.map((w) => w.playlistaNazwa)).toEqual(['Pierwsza', 'Druga']);
  });

  it('A2: playlista, której nie można edytować, nie wchodzi na E3', () => {
    const utwor = { id: 'tr-2', adres: 'spotify:track:tr-2', tytul: 'Cudzy', wykonawcy: ['Y'], album: 'B', rok: 2019, dostepny: false };
    const wiersze = wierszeNiedostepnych([
      { id: 'pl-obca', nazwa: 'Obca', mozliwaEdycja: false, pozycje: [{ numer: 1, rodzaj: 'utwor', utwor }] },
    ]);
    expect(wiersze).toHaveLength(0);
  });

  it('odmiana dopisku: 2–4 wystąpienia, 5 i więcej wystąpień', () => {
    expect(opisWystapien([1])).toBeNull();
    expect(opisWystapien([2, 7])).toBe('2 wystąpienia (pozycje 2 i 7)');
    expect(opisWystapien([1, 2, 3])).toBe('3 wystąpienia (pozycje 1, 2 i 3)');
    expect(opisWystapien([1, 2, 3, 4, 5])).toBe('5 wystąpień (pozycje 1, 2, 3, 4 i 5)');
  });
});

describe('F03 · atrybucja Spotify w stopce', () => {
  it('F03-KA8: E1, E2 i E3 mają w stopce pełne logo Spotify o szerokości co najmniej 70 px', async () => {
    const playlisty = await wczytane();
    const ekrany = [
      widokE1({ playlisty, licznik: 12 }),
      widokE2({ playlista: playlistaPoNazwie(playlisty, 'Poranek') }),
      widokE3({ playlisty }),
    ];

    for (const html of ekrany) {
      const logo = html.match(/<img class="stopka__logo"[^>]*>/)?.[0] ?? '';
      expect(logo).not.toBe('');
      expect(logo).toContain(`src="${LOGO_SPOTIFY.adres}"`);
      expect(logo).toContain('alt="Spotify"');

      const szerokosc = Number(logo.match(/width="(\d+)"/)?.[1]);
      expect(szerokosc).toBeGreaterThanOrEqual(MINIMALNA_SZEROKOSC_LOGO);
      expect(LOGO_SPOTIFY.szerokosc).toBeGreaterThanOrEqual(MINIMALNA_SZEROKOSC_LOGO);
    }
  });

  it('A16: dopisek „Nieoficjalne narzędzie” zostaje w stopce obok logo', async () => {
    const playlisty = await wczytane();
    expect(widokE3({ playlisty })).toContain('Nieoficjalne narzędzie, niezwiązane ze Spotify');
  });
});
