/**
 * Odsłuch na E2 — liście utworów playlisty (dopisany 28.11.2026 na prośbę
 * właściciela: „dokładnie tak jak na liście wyboru zamiennika”, czyli E4
 * z karty F07).
 *
 * Sprawdzamy: ▶ przy dostępnych utworach i jego brak przy niedostępnych,
 * „Odtwarzanie…” i pasek odtwarzacza na dole E2, pauzę i ■ z paska, brak
 * Premium, zatrzymanie po wyjściu z E2 (także przez „Zamień”) i brak zapisu
 * (N1). Wszystko przez `src/main.js` na atrapie Spotify i atrapie
 * odtwarzacza z F00 (F00-KA4, N3).
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { wlaczAtrape } from '../src/atrapa/fetch.js';
import { daneStartowe } from '../src/atrapa/dane-startowe.js';
import { utworzAtrapeOdtwarzacza } from '../src/atrapa/odtwarzacz.js';
import { ustawToken, zapomnijToken } from '../src/spotify/zapytania.js';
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
  ETYKIETA_WSTRZYMANO,
  KOMUNIKAT_BRAK_PREMIUM,
} from '../src/widoki/e4.js';
import { KOMUNIKAT_BRAK_UPRAWNIEN_ODSLUCHU_E2, widokE2 } from '../src/widoki/e2.js';
import { kliknieto, narysuj, znajdzPlayliste } from '../src/main.js';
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
const ADRES_POWROTU = 'http://127.0.0.1:5173/';

let atrapa;
let silnik;
let element;

function atrapaElementu() {
  return { innerHTML: '', querySelector: () => null, insertAdjacentHTML() {} };
}

async function zaloguj() {
  await przygotujLogowanie();
  const powrot = new URL(ADRES_POWROTU);
  powrot.searchParams.set('code', 'atrapa-kod');
  powrot.searchParams.set('state', stanLogowania() ?? '');
  await odbierzPowrot(powrot.toString());
}

function polecenia() {
  return silnik.dziennik.map((p) => p.polecenie);
}

function zapisyDanych() {
  return atrapa.zapisy.filter((z) => z.sciezka !== '/api/token');
}

/** Wiersz E2 o danym numerze pozycji. */
function wiersz(html, numer) {
  return html.match(new RegExp(`<li class="wiersz[^"]*" data-numer="${numer}">[\\s\\S]*?</li>`))?.[0] ?? '';
}

function pasek(html) {
  return html.match(/<section class="odtwarzacz"[\s\S]*?<\/section>/)?.[0] ?? '';
}

const klik = (akcja, wersja) => kliknieto(element, { dataset: { akcja, wersja } });

/**
 * Wchodzi na E2 playlisty, która ma i dostępne, i niedostępne utwory
 * (wybór z danych startowych, nie wpisany na sztywno).
 */
async function wejdzNaE2() {
  globalThis.window.location.hash = '#playlisty';
  await narysuj(element, '#playlisty');
  const html = element.innerHTML;
  const id = [...html.matchAll(/data-playlista="([^"]+)"/g)]
    .map((m) => m[1])
    .find((kandydat) => {
      const p = znajdzPlayliste(kandydat);
      const pozycje = p?.pozycje ?? [];
      return pozycje.some((x) => x.utwor?.dostepny === false)
        && pozycje.some((x) => x.rodzaj === 'utwor' && x.utwor?.dostepny !== false && x.utwor?.adres);
    });
  const playlista = znajdzPlayliste(id);
  const trasa = `#playlista/${id}`;
  globalThis.window.location.hash = trasa;
  await narysuj(element, trasa);
  const dostepna = playlista.pozycje.find((x) => x.rodzaj === 'utwor' && x.utwor?.dostepny !== false && x.utwor?.adres);
  const niedostepna = playlista.pozycje.find((x) => x.utwor?.dostepny === false);
  return { playlista, trasa, dostepna, niedostepna };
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

describe('E2 · odsłuch utworów z playlisty (jak na E4)', () => {
  it('dostępny utwór ma ▶, niedostępny nie ma', async () => {
    const { dostepna, niedostepna } = await wejdzNaE2();
    expect(wiersz(element.innerHTML, dostepna.numer)).toContain('data-akcja="odsluchaj"');
    expect(wiersz(element.innerHTML, niedostepna.numer)).not.toContain('data-akcja="odsluchaj"');
    // Niedostępny nadal ma „Zamień” — nic z F03 nie zniknęło.
    expect(wiersz(element.innerHTML, niedostepna.numer)).toContain('data-akcja="zamien"');
  });

  it('▶ odtwarza utwór: „Odtwarzanie…” w wierszu i pasek odtwarzacza na dole E2', async () => {
    const { dostepna } = await wejdzNaE2();
    await klik('odsluchaj', dostepna.utwor.adres);

    expect(polecenia()).toEqual(['odtworz']);
    expect(stanOdsluchu().adresUtworu).toBe(dostepna.utwor.adres);
    const w = wiersz(element.innerHTML, dostepna.numer);
    expect(w).toContain(ETYKIETA_ODTWARZANIE);
    expect(w).toContain('przycisk-odsluch--gra');
    expect(pasek(element.innerHTML)).toContain(dostepna.utwor.tytul);
  });

  it('▶ przy grającym utworze i pauza na pasku wstrzymują, ■ zamyka pasek', async () => {
    const { dostepna } = await wejdzNaE2();
    await klik('odsluchaj', dostepna.utwor.adres);
    await klik('odsluchaj', dostepna.utwor.adres);
    expect(wiersz(element.innerHTML, dostepna.numer)).toContain(ETYKIETA_WSTRZYMANO);

    await klik('przelacz-pauze');
    expect(wiersz(element.innerHTML, dostepna.numer)).toContain(ETYKIETA_ODTWARZANIE);

    await klik('zamknij-odtwarzacz');
    expect(pasek(element.innerHTML)).toBe('');
    expect(polecenia()).toEqual(['odtworz', 'wstrzymaj', 'wznow', 'zatrzymaj']);
  });

  it('wyjście z E2 na E1 zatrzymuje odsłuch', async () => {
    const { dostepna } = await wejdzNaE2();
    await klik('odsluchaj', dostepna.utwor.adres);
    globalThis.window.location.hash = '#playlisty';
    await narysuj(element, '#playlisty');
    expect(stanOdsluchu().odtwarza).toBe(false);
    expect(polecenia()).toEqual(['odtworz', 'zatrzymaj']);
  });

  it('„Zamień” w trakcie odsłuchu na E2 zatrzymuje go przed wejściem na E4', async () => {
    const { playlista, dostepna, niedostepna } = await wejdzNaE2();
    await klik('odsluchaj', dostepna.utwor.adres);
    const trasa = `#zamiennik/${playlista.id}/${niedostepna.numer}/e2`;
    globalThis.window.location.hash = trasa;
    await narysuj(element, trasa);
    expect(stanOdsluchu().odtwarza).toBe(false);
    expect(pasek(element.innerHTML)).toBe('');
  });

  it('odsłuch na E2 niczego nie zapisuje (N1)', async () => {
    const { dostepna } = await wejdzNaE2();
    await klik('odsluchaj', dostepna.utwor.adres);
    await klik('przewin-naprzod');
    await klik('zamknij-odtwarzacz');
    expect(zapisyDanych()).toEqual([]);
  });

  it('konto bez Premium: informacja nad listą i nieaktywne ▶, nic nie gra', async () => {
    wyloguj();
    atrapa.uzytkownik = 'uzytkownik-b';
    await zaloguj();
    const { dostepna } = await wejdzNaE2();

    expect(element.innerHTML).toContain(KOMUNIKAT_BRAK_PREMIUM);
    expect(wiersz(element.innerHTML, dostepna.numer)).toContain('aria-disabled="true"');
    await klik('odsluchaj', dostepna.utwor.adres);
    expect(polecenia()).toEqual([]);
  });

  it('sesja bez uprawnień do odtwarzania: prośba o ponowne logowanie mówi o utworach', () => {
    const playlista = {
      id: 'pl-x', nazwa: 'X', mozliwaEdycja: true,
      pozycje: [{ numer: 1, rodzaj: 'utwor', utwor: { adres: 'spotify:track:x', tytul: 'X', dostepny: true } }],
    };
    const html = widokE2({ playlista, konto: { premium: true }, uprawnieniaOdsluchu: false });
    expect(html).toContain(KOMUNIKAT_BRAK_UPRAWNIEN_ODSLUCHU_E2);
    expect(html).toContain('data-akcja="zaloguj-ponownie"');
    expect(html).toContain('aria-disabled="true"');
  });
});
