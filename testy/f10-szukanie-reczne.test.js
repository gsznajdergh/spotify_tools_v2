/**
 * Karta F10 — „Wyszukaj inny utwór samodzielnie” na E4 (prośba właściciela
 * z 28.11.2026; wzór: prototyp_v5.html).
 *
 * Kryteria F10-KA1 … F10-KA7: wyszukiwanie po wykonawcy i/lub tytule od
 * 2 znaków, do 5 najnowszych dostępnych utworów, wyniki przybliżone, gdy
 * dokładne nic nie dały, wiersz wyniku działa jak wiersz wersji (▶, wybór,
 * „Zapisz”), zapis wyniku na tej samej pozycji (N2), błąd z „Spróbuj
 * ponownie”, wyczyszczenie pól czyści wyniki i wybór.
 *
 * Wszystko na atrapie Spotify z F00 (F00-KA4, N3).
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { wlaczAtrape } from '../src/atrapa/fetch.js';
import { daneStartowe } from '../src/atrapa/dane-startowe.js';
import { utworzAtrapeOdtwarzacza } from '../src/atrapa/odtwarzacz.js';
import { ustawToken, zapomnijToken } from '../src/spotify/zapytania.js';
import { naUtwor } from '../src/spotify/dostepnosc.js';
import {
  MAKS_STRON, MAKS_WERSJI, czyGotoweDoSzukania, szukajDowolnych,
} from '../src/spotify/szukanie.js';
import {
  silnikNaAtrapie,
  stanOdsluchu,
  ustawFabrykeSilnika,
  ustawSilnikOdsluchu,
  ustawSluchaczaOdsluchu,
  zapomnijOdsluch,
} from '../src/spotify/odtwarzacz.js';
import {
  ETYKIETA_ODTWARZANIE,
  KOMUNIKAT_BRAK_UTWOROW,
  KOMUNIKAT_BRAK_WERSJI,
  KOMUNIKAT_PRZYBLIZONE,
  KOMUNIKAT_SZUKAM_UTWOROW,
  NAGLOWEK_SZUKANIA_RECZNEGO,
  widokE4,
} from '../src/widoki/e4.js';
import {
  kliknieto, narysuj, szukajRecznie, wpiszWSzukanie, zapomnijStanE4,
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
const KONTO = { kraj: 'PL', premium: true };
const ADRES_POWROTU = 'http://127.0.0.1:5173/';

let atrapa;
let silnik;
let element;

function atrapaElementu() {
  return { innerHTML: '', querySelector: () => null, insertAdjacentHTML() {} };
}

function zapytaniaSzukania() {
  return atrapa.zapytania.filter((z) => z.sciezka === '/v1/search');
}

function zapisyDanych() {
  return atrapa.zapisy.filter((z) => z.sciezka !== '/api/token');
}

/** Sekcja wyszukiwania ręcznego z HTML ekranu. */
function sekcja(html) {
  return html.match(/<section class="szukaj-recznie"[\s\S]*?<\/section>/)?.[0] ?? '';
}

/** Adresy utworów w wynikach wyszukiwania ręcznego, w kolejności na ekranie. */
function adresyWynikow(html) {
  return [...sekcja(html).matchAll(/data-akcja="wybierz-wiersz" data-wersja="([^"]+)"/g)].map((m) => m[1]);
}

function przyciskZapisu(html) {
  return html.match(/<button[^>]*data-akcja="zapisz-zamiane"[\s\S]*?<\/button>/)?.[0] ?? '';
}

async function zaloguj() {
  await przygotujLogowanie();
  const powrot = new URL(ADRES_POWROTU);
  powrot.searchParams.set('code', 'atrapa-kod');
  powrot.searchParams.set('state', stanLogowania() ?? '');
  await odbierzPowrot(powrot.toString());
}

const klik = (akcja, wersja) => kliknieto(element, { dataset: { akcja, wersja } });

/** Wejście na E4 dla „Ostatni deszcz” (Poranek, pozycja 4) przez `main.js`. */
async function wejdzNaE4(trasa = '#zamiennik/pl-poranek/4/e2') {
  globalThis.window.location.hash = '#playlisty';
  await narysuj(element, '#playlisty');
  globalThis.window.location.hash = trasa;
  await narysuj(element, trasa);
}

beforeEach(async () => {
  atrapa = wlaczAtrape({ uzytkownik: 'uzytkownik-a', dane: daneStartowe() });
  ustawToken(TOKEN);
  silnik = silnikNaAtrapie(utworzAtrapeOdtwarzacza({ premium: true }), { zegar: () => 1_000_000 });
  ustawSilnikOdsluchu(silnik);
  ustawSrodowisko(srodowiskoPamieci({ adres: ADRES_POWROTU }));
  ustawKonfiguracje({ idKlienta: 'identyfikator-testowy', adresPowrotu: ADRES_POWROTU });
  globalThis.window = { location: { hash: '' } };
  element = atrapaElementu();
  await zaloguj();
});

afterEach(() => {
  zapomnijStanE4();
  wyloguj();
  ustawSrodowisko(null);
  ustawKonfiguracje(null);
  delete globalThis.window;
  atrapa?.wylacz?.();
  zapomnijToken();
  zapomnijOdsluch();
  ustawSilnikOdsluchu(null);
  ustawFabrykeSilnika(null);
  ustawSluchaczaOdsluchu(null);
});

// ---------------------------------------------------------------------------

describe('F10-KA1 · wyszukiwanie po wykonawcy i/lub tytule', () => {
  it('sam wykonawca: do 5 dostępnych utworów, od najnowszego roku', async () => {
    const { wyniki, przyblizone } = await szukajDowolnych({ wykonawca: 'Jan Brzoza', konto: KONTO });
    expect(przyblizone).toBe(false);
    expect(wyniki.length).toBeGreaterThan(0);
    expect(wyniki.length).toBeLessThanOrEqual(MAKS_WERSJI);
    for (const w of wyniki) {
      expect(w.dostepny).toBe(true);
      expect(w.wykonawcy[0]).toBe('Jan Brzoza');
    }
    const lata = wyniki.map((w) => w.rok);
    expect(lata).toEqual([...lata].sort((a, b) => b - a));
  });

  it('dokładne zapytanie łączy filtry pól: track:"…" artist:"…"', async () => {
    await szukajDowolnych({ wykonawca: 'Jan Brzoza', tytul: 'Rozkład jazdy', konto: KONTO });
    expect(zapytaniaSzukania()[0].parametry.q).toBe('track:"Rozkład jazdy" artist:"Jan Brzoza"');
  });

  it('mniej niż 2 znaki w obu polach: nic nie idzie do Spotify', async () => {
    expect(czyGotoweDoSzukania({ wykonawca: 'J', tytul: ' ' })).toBe(false);
    const wynik = await szukajDowolnych({ wykonawca: 'J', tytul: 'R', konto: KONTO });
    expect(wynik.wyniki).toEqual([]);
    expect(zapytaniaSzukania()).toHaveLength(0);
  });

  it('pomija sam niedostępny utwór, niedostępne wersje i wersje już pokazane wyżej', async () => {
    const dane = daneStartowe();
    const niedostepny = naUtwor(dane.playlisty.find((p) => p.id === 'pl-poranek')._pozycje[3].track);
    const { wyniki: wszystkie } = await szukajDowolnych({ wykonawca: 'Ola Wrona', konto: KONTO });
    const { wyniki } = await szukajDowolnych({
      wykonawca: 'Ola Wrona', pomin: niedostepny, bezTych: [wszystkie[0]], konto: KONTO,
    });
    const adresy = wyniki.map((w) => w.adres);
    expect(adresy).not.toContain(niedostepny.adres);
    expect(adresy).not.toContain(wszystkie[0].adres);
    expect(wyniki.every((w) => w.dostepny)).toBe(true);
  });

  it('nie więcej niż 6 zapytań na jedno wyszukiwanie (3 strony × 2 próby)', async () => {
    await szukajDowolnych({ wykonawca: 'Nikt Taki', tytul: 'Nie istnieje', konto: KONTO });
    expect(zapytaniaSzukania().length).toBeLessThanOrEqual(2 * MAKS_STRON);
  });
});

describe('F10-KA2 · wyniki przybliżone, gdy dokładne nic nie dały', () => {
  it('literówka bez polskich znaków: zwykłe słowa i dopisek o wynikach przybliżonych', async () => {
    const { wyniki, przyblizone } = await szukajDowolnych({
      wykonawca: 'Jan Brzoza', tytul: 'Rozklad jazdy', konto: KONTO,
    });
    expect(przyblizone).toBe(true);
    expect(wyniki.length).toBeGreaterThan(0);
    const ostatnie = zapytaniaSzukania().at(-1).parametry.q;
    expect(ostatnie).toBe('Jan Brzoza Rozklad jazdy');
  });
});

describe('F10-KA3 · sekcja na E4 wygląda i działa jak w prototypie v5', () => {
  it('pod listą wersji: nagłówek, pola „Wykonawca” i „Tytuł”, rola wyszukiwarki', async () => {
    await wejdzNaE4();
    const html = element.innerHTML;
    const s = sekcja(html);
    expect(s).toContain(NAGLOWEK_SZUKANIA_RECZNEGO);
    expect(s).toContain('role="search"');
    expect(s).toContain('data-pole="szukaj-wykonawca"');
    expect(s).toContain('data-pole="szukaj-tytul"');
    expect(html.indexOf('class="szukaj-recznie"')).toBeGreaterThan(html.indexOf('Dostępne wersje'));
    expect(html.indexOf('class="szukaj-recznie"')).toBeLessThan(html.indexOf('data-akcja="zapisz-zamiane"'));
  });

  it('w trakcie: „Szukamy utworów…”, potem wiersze z ▶, albumem i rokiem', async () => {
    await wejdzNaE4();
    await wpiszWSzukanie(element, 'szukaj-wykonawca', 'Jan Brzoza');
    const obietnica = szukajRecznie(element);
    expect(sekcja(element.innerHTML)).toContain(KOMUNIKAT_SZUKAM_UTWOROW);
    await obietnica;

    const adresy = adresyWynikow(element.innerHTML);
    expect(adresy.length).toBeGreaterThan(0);
    expect(sekcja(element.innerHTML)).toContain('data-akcja="odsluchaj"');
    expect(sekcja(element.innerHTML)).toContain('wersja__album');
    expect(sekcja(element.innerHTML)).toContain('wersja__rok');
  });

  it('nic nie znaleziono: komunikat z prototypu', async () => {
    await wejdzNaE4();
    await wpiszWSzukanie(element, 'szukaj-tytul', 'Zupełnie nieznany tytuł');
    await szukajRecznie(element);
    expect(sekcja(element.innerHTML)).toContain(KOMUNIKAT_BRAK_UTWOROW);
  });

  it('wynik przybliżony ma dopisek nad listą', async () => {
    await wejdzNaE4();
    await wpiszWSzukanie(element, 'szukaj-wykonawca', 'Jan Brzoza');
    await wpiszWSzukanie(element, 'szukaj-tytul', 'Rozklad jazdy');
    await szukajRecznie(element);
    expect(sekcja(element.innerHTML)).toContain(KOMUNIKAT_PRZYBLIZONE);
  });

  it('to samo zapytanie drugi raz nie idzie do Spotify (R4)', async () => {
    await wejdzNaE4();
    await wpiszWSzukanie(element, 'szukaj-wykonawca', 'Jan Brzoza');
    await szukajRecznie(element);
    const ile = zapytaniaSzukania().length;
    await szukajRecznie(element);
    expect(zapytaniaSzukania()).toHaveLength(ile);
  });
});

describe('F10-KA4 · wynik wybiera się, odsłuchuje i zapisuje jak wersja', () => {
  it('kliknięcie w wiersz wyniku wybiera go i włącza „Zapisz”', async () => {
    await wejdzNaE4();
    await wpiszWSzukanie(element, 'szukaj-wykonawca', 'Jan Brzoza');
    await szukajRecznie(element);
    const [pierwszy] = adresyWynikow(element.innerHTML);

    await klik('wybierz-wiersz', pierwszy);

    expect(sekcja(element.innerHTML)).toContain('wersja--wybrana');
    expect(przyciskZapisu(element.innerHTML)).not.toContain('disabled');
    // Wybór jest jeden: lista wersji nic nie ma zaznaczonego.
    expect(element.innerHTML.match(/wersja--wybrana/g)).toHaveLength(1);
  });

  it('▶ przy wyniku odtwarza go i pokazuje pasek odtwarzacza', async () => {
    await wejdzNaE4();
    await wpiszWSzukanie(element, 'szukaj-wykonawca', 'Jan Brzoza');
    await szukajRecznie(element);
    const [pierwszy] = adresyWynikow(element.innerHTML);

    await klik('odsluchaj', pierwszy);

    expect(stanOdsluchu().adresUtworu).toBe(pierwszy);
    expect(sekcja(element.innerHTML)).toContain(ETYKIETA_ODTWARZANIE);
    expect(element.innerHTML).toContain('<section class="odtwarzacz"');
  });

  it('„Zapisz” wstawia wybrany wynik na tę samą pozycję (N2)', async () => {
    await wejdzNaE4();
    await wpiszWSzukanie(element, 'szukaj-wykonawca', 'Jan Brzoza');
    await szukajRecznie(element);
    const [pierwszy] = adresyWynikow(element.innerHTML);
    await klik('wybierz-wiersz', pierwszy);

    await klik('zapisz-zamiane');

    const dodanie = zapisyDanych().find((z) => z.metoda === 'POST' && z.sciezka === '/v1/playlists/pl-poranek/items');
    expect(dodanie).toBeDefined();
    const pozycja = atrapa.dane.playlisty.find((p) => p.id === 'pl-poranek')._pozycje[3];
    expect(pozycja.track.uri).toBe(pierwszy);
  });

  it('samo wyszukiwanie i odsłuch niczego nie zapisują (N1)', async () => {
    await wejdzNaE4();
    await wpiszWSzukanie(element, 'szukaj-wykonawca', 'Jan Brzoza');
    await szukajRecznie(element);
    await klik('odsluchaj', adresyWynikow(element.innerHTML)[0]);
    await klik('zamknij-odtwarzacz');
    expect(zapisyDanych()).toEqual([]);
  });
});

describe('F10-KA5 · wyczyszczenie pól czyści wyniki i wybór', () => {
  it('poniżej 2 znaków wyniki znikają, a wybrany wynik przestaje być wybrany', async () => {
    await wejdzNaE4();
    await wpiszWSzukanie(element, 'szukaj-wykonawca', 'Jan Brzoza');
    await szukajRecznie(element);
    await klik('wybierz-wiersz', adresyWynikow(element.innerHTML)[0]);

    await wpiszWSzukanie(element, 'szukaj-wykonawca', 'J');

    expect(adresyWynikow(element.innerHTML)).toHaveLength(0);
    expect(przyciskZapisu(element.innerHTML)).toContain('disabled');
  });
});

describe('F10-KA6 · błąd wyszukiwania', () => {
  it('brak połączenia: komunikat i „Spróbuj ponownie”; ponowienie pokazuje wyniki', async () => {
    await wejdzNaE4();
    atrapa.scenariusz('brak-polaczenia', { razy: 1, sciezka: '/v1/search' });
    await wpiszWSzukanie(element, 'szukaj-wykonawca', 'Jan Brzoza');
    await szukajRecznie(element);
    const s = sekcja(element.innerHTML);
    expect(s).toContain('role="alert"');
    expect(s).toContain('data-akcja="szukaj-recznie-ponow"');
    expect(adresyWynikow(element.innerHTML)).toHaveLength(0);

    await klik('szukaj-recznie-ponow');
    expect(adresyWynikow(element.innerHTML).length).toBeGreaterThan(0);
  });
});

describe('F10-KA7 · brak wersji: wyszukiwanie ręczne ratuje zamianę', () => {
  it('bez wersji sekcja jest, „Zapisz” pojawia się dopiero przy wynikach', () => {
    const playlista = { id: 'pl-poranek', nazwa: 'Poranek', mozliwaEdycja: true };
    const utwor = { id: 'x', adres: 'spotify:track:x', tytul: 'Nic', wykonawcy: ['Cisza'], dostepny: false };

    const bez = widokE4({ playlista, numer: 1, utwor, wersje: [], konto: KONTO });
    expect(bez).toContain(KOMUNIKAT_BRAK_WERSJI);
    expect(bez).toContain(NAGLOWEK_SZUKANIA_RECZNEGO);
    expect(bez).not.toContain('data-akcja="zapisz-zamiane"');

    const wynik = { id: 'y', adres: 'spotify:track:y', tytul: 'Coś', wykonawcy: ['Ktoś'], album: 'A', rok: 2020, dostepny: true };
    const zWynikami = widokE4({
      playlista, numer: 1, utwor, wersje: [], konto: KONTO,
      szukanieReczne: { wykonawca: 'Ktoś', tytul: '', stan: 'gotowe', wyniki: [wynik], przyblizone: false, blad: null },
    });
    expect(zWynikami).toContain(KOMUNIKAT_BRAK_WERSJI);
    expect(zWynikami).toContain('data-akcja="zapisz-zamiane"');
    expect(zWynikami).toContain('data-wersja="spotify:track:y"');
  });
});
