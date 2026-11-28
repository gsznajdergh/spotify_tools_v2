/**
 * Niezmiennik N2a (AGENTS.md, specyfikacja sekcja 7, A18):
 * „przy zamianie w Polubionych aplikacja nigdy nie usuwa niedostępnego utworu,
 * zanim nie potwierdzi dodania wybranego”.
 *
 * Plik założony w karcie F09, bo dopiero ona buduje zapis w Polubionych
 * (docs/plan.md, sekcja 6). Od tej chwili zostaje bez zmian.
 *
 * Sposób sprawdzenia jest ten sam, co opisuje specyfikacja: atrapa zwraca błąd
 * przy dodaniu, a test patrzy, czy niedostępny utwór został i czy licznik się
 * nie zmienił. Dodatkowo sprawdzamy kolejność samych zapytań — to ona jest
 * istotą tego niezmiennika: `DELETE` nie może wyjść przed `PUT` w żadnym
 * przebiegu, także udanym.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { wlaczAtrape } from '../src/atrapa/fetch.js';
import { daneStartowe } from '../src/atrapa/dane-startowe.js';
import { ustawOdnawianie, ustawToken, zapomnijToken } from '../src/spotify/zapytania.js';
import { licznikNiedostepnych } from '../src/spotify/dostepnosc.js';
import { szukajZamiennikow } from '../src/spotify/szukanie.js';
import {
  BladNieusunietegoUtworu,
  wczytajPolubione,
  zapiszZamianeWPolubionych,
} from '../src/spotify/biblioteka.js';
import { wczytajNaE1 } from '../src/main.js';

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

/** Pierwszy niedostępny utwór w Polubionych razem z zaproponowaną wersją. */
async function przygotuj() {
  const { playlisty, polubione, licznik } = await wczytajNaE1({ odczekaj: BEZ_ZWLOKI });
  const pozycja = polubione.pozycje.find((p) => p.utwor?.dostepny === false);
  const utwor = pozycja.utwor;
  const { wersje } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj: BEZ_ZWLOKI });
  const juzNaLiscie = await adresyWSpotify();
  // Wersja, której jeszcze nie ma w Polubionych — inaczej trafilibyśmy na A19,
  // gdzie dodania nie ma wcale i nie byłoby czego sprawdzać.
  const wersja = wersje.find((w) => !juzNaLiscie.includes(w.adres));
  return {
    playlisty, polubione, licznik, utwor, wersja, zapisyPrzed: atrapa.zapisy.length,
  };
}

/** Zapytania zmieniające bibliotekę, w kolejności wysłania. */
function metodyZapisu(od = 0) {
  return atrapa.zapisy.slice(od)
    .filter((z) => z.sciezka === '/v1/me/library')
    .map((z) => z.metoda);
}

describe('N2a · niedostępny utwór znika dopiero po potwierdzonym dodaniu', () => {
  it('nieudane dodanie: niedostępny utwór zostaje, licznik bez zmian', async () => {
    const { playlisty, utwor, wersja, licznik, zapisyPrzed } = await przygotuj();
    const przed = await adresyWSpotify();

    atrapa.scenariusz('blad-zapisu', { razy: 1, sciezka: '/v1/me/library', metoda: 'PUT' });

    let bylBlad = false;
    try {
      await zapiszZamianeWPolubionych({ utwor, adresWybranej: wersja.adres, odczekaj: BEZ_ZWLOKI });
    } catch {
      bylBlad = true;
    }

    expect(bylBlad).toBe(true);
    expect(await adresyWSpotify()).toEqual(przed);
    expect(przed).toContain(utwor.adres);
    expect(licznikNiedostepnych(playlisty)).toBe(licznik);
    // Najważniejsze: po nieudanym dodaniu nie poszło ŻADNE usunięcie.
    expect(metodyZapisu(zapisyPrzed)).toEqual(['PUT']);
  });

  it('brak połączenia przy dodaniu też nie usuwa niczego', async () => {
    const { utwor, wersja, zapisyPrzed } = await przygotuj();
    const przed = await adresyWSpotify();

    atrapa.scenariusz('brak-polaczenia', { razy: 1, sciezka: '/v1/me/library', metoda: 'PUT' });

    let bylBlad = false;
    try {
      await zapiszZamianeWPolubionych({ utwor, adresWybranej: wersja.adres, odczekaj: BEZ_ZWLOKI });
    } catch {
      bylBlad = true;
    }

    expect(bylBlad).toBe(true);
    expect(await adresyWSpotify()).toEqual(przed);
    // Atrapa zapisuje każdą PRÓBĘ zapytania, także tę, którą zaraz oblewa —
    // istotne jest, że po nieudanym dodaniu nie wyszło żadne usunięcie.
    expect(metodyZapisu(zapisyPrzed)).not.toContain('DELETE');
  });

  it('udana zamiana: dodanie wychodzi przed usunięciem', async () => {
    const { utwor, wersja, zapisyPrzed } = await przygotuj();

    await zapiszZamianeWPolubionych({ utwor, adresWybranej: wersja.adres, odczekaj: BEZ_ZWLOKI });

    expect(metodyZapisu(zapisyPrzed)).toEqual(['PUT', 'DELETE']);
    const po = await adresyWSpotify();
    expect(po).not.toContain(utwor.adres);
    expect(po).toContain(wersja.adres);
  });

  it('nieudane usunięcie: niedostępny zostaje, a licznik maleje dopiero po ponowieniu (A18)', async () => {
    const { playlisty, utwor, wersja, licznik } = await przygotuj();

    atrapa.scenariusz('blad-zapisu', { razy: 1, sciezka: '/v1/me/library', metoda: 'DELETE' });

    let powod = null;
    try {
      await zapiszZamianeWPolubionych({ utwor, adresWybranej: wersja.adres, odczekaj: BEZ_ZWLOKI });
    } catch (e) {
      powod = e;
    }

    // Stan z A18: w Polubionych stoją oba utwory. Licznik liczymy z danych
    // wczytanych, których ta nieudana zamiana nie zmieniła.
    expect(powod instanceof BladNieusunietegoUtworu).toBe(true);
    expect(await adresyWSpotify()).toContain(utwor.adres);
    expect(licznikNiedostepnych(playlisty)).toBe(licznik);
  });

  it('odnowienie tokenu powtarza zapytanie zapisu i nie robi duplikatu (uwaga Z7)', async () => {
    // Plan (docs/plan.md, uwaga Z7 z Fazy C dla F06) zostawił karcie F09
    // potwierdzenie, że ten sam mechanizm jest bezpieczny dla `/me/library`:
    // po 401 `zapytaj` odnawia token i powtarza TO SAMO zapytanie, niezależnie
    // od metody. Oba kierunki muszą być idempotentne, inaczej powtórzone
    // dodanie dałoby ten sam utwór dwa razy.
    const { utwor, wersja, zapisyPrzed } = await przygotuj();
    ustawOdnawianie(async () => TOKEN);

    try {
      atrapa.scenariusz('token-wygasl', { razy: 1, sciezka: '/v1/me/library', metoda: 'PUT' });
      atrapa.scenariusz('token-wygasl', { razy: 1, sciezka: '/v1/me/library', metoda: 'DELETE' });

      await zapiszZamianeWPolubionych({ utwor, adresWybranej: wersja.adres, odczekaj: BEZ_ZWLOKI });

      // Każde zapytanie poszło dwa razy: raz z 401, raz po odnowieniu tokenu.
      expect(metodyZapisu(zapisyPrzed)).toEqual(['PUT', 'PUT', 'DELETE', 'DELETE']);

      const po = await adresyWSpotify();
      expect(po.filter((adres) => adres === wersja.adres)).toHaveLength(1);
      expect(po).not.toContain(utwor.adres);
    } finally {
      ustawOdnawianie(null);
    }
  });

  it('niedostępny utwór nigdy nie zniknął bez zamiennika na liście', async () => {
    // Przebieg po przebiegu: po każdym możliwym punkcie awarii w Polubionych
    // musi stać albo stary utwór, albo nowa wersja — nigdy ani jeden, ani drugi.
    for (const metoda of ['PUT', 'DELETE']) {
      atrapa.wylacz();
      dane = daneStartowe();
      atrapa = wlaczAtrape({ uzytkownik: 'uzytkownik-a', dane });
      ustawToken(TOKEN);

      const { utwor, wersja } = await przygotuj();
      atrapa.scenariusz('blad-zapisu', { razy: 1, sciezka: '/v1/me/library', metoda });

      try {
        await zapiszZamianeWPolubionych({ utwor, adresWybranej: wersja.adres, odczekaj: BEZ_ZWLOKI });
      } catch { /* oba przebiegi mają się nie udać */ }

      const po = await adresyWSpotify();
      expect(po.includes(utwor.adres) || po.includes(wersja.adres)).toBe(true);
    }
  });
});
