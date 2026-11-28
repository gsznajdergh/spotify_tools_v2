/**
 * Karta F05 — wyszukiwanie zamienników (E4).
 *
 * Kryteria akceptacji w tym pliku: F05-KA1 … F05-KA6, plus przypadki brzegowe
 * z karty (brak roku, stronicowanie z R4, limit 3 stron, 429, inny błąd).
 *
 * Liczby nie są wpisane w test: ile wersji ma dany utwór, wyliczamy z surowych
 * danych atrapy regułą napisaną tutaj osobno od kodu aplikacji (docs/plan.md,
 * sekcja 6 i P9). Gdyby test wołał `szukajZamiennikow()` po to, żeby ustalić
 * oczekiwany wynik, sprawdzałby sam siebie.
 *
 * Wszystko idzie przez atrapę Spotify; żadne zapytanie nie wychodzi poza nią
 * (F00-KA4, N3).
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { wlaczAtrape } from '../src/atrapa/fetch.js';
import { daneStartowe, utwor as utworAtrapy } from '../src/atrapa/dane-startowe.js';
import { ustawToken, zapomnijToken } from '../src/spotify/zapytania.js';
import { wczytajWszystko } from '../src/spotify/playlisty.js';
import { naUtwor } from '../src/spotify/dostepnosc.js';
import {
  MAKS_STRON,
  MAKS_WERSJI,
  TRYB_DOPASOWANIA,
  czyTenSamTytul,
  czyTenSamWykonawca,
  szukajZamiennikow,
  tytulBazowy,
} from '../src/spotify/szukanie.js';
import {
  KOMUNIKAT_BRAK_WERSJI,
  KOMUNIKAT_INNI_WYKONAWCY,
  PODPOWIEDZ_WYBORU,
  kluczWersji,
  widokE4,
} from '../src/widoki/e4.js';
import { LOGO_SPOTIFY } from '../src/widoki/sesja.js';

const TOKEN = 'atrapa-token-dostepu';

let atrapa;
let dane;
let odczekaj;

beforeEach(() => {
  dane = daneStartowe();
  atrapa = wlaczAtrape({ uzytkownik: 'uzytkownik-a', dane });
  ustawToken(TOKEN);
  // Czekanie po 429 bez prawdziwej zwłoki (tak samo jak w testach F02).
  odczekaj = vi.fn(async () => {});
});

afterEach(() => {
  atrapa?.wylacz?.();
  zapomnijToken();
});

/** Konto, z którego bierze się `market` (D3). */
const KONTO = { kraj: 'PL' };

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

/** Zapytania wyszukiwania, które atrapa obsłużyła. */
function zapytaniaSzukania() {
  return atrapa.zapytania.filter((z) => z.sciezka === '/v1/search');
}

/**
 * Oczekiwane wersje dla klucza z danych atrapy — reguła z karty F05:
 * tylko dostępne (`is_playable !== false`), od najnowszego roku wydania.
 * Napisana tutaj od zera, nie wołana z `szukanie.js`.
 */
function oczekiwaneWersje(klucz, { tenSamWykonawcaCo = null } = {}) {
  let wersje = (dane.wersje[klucz] ?? []).filter((w) => w.is_playable !== false);
  if (tenSamWykonawcaCo) {
    const chciany = tenSamWykonawcaCo.toLowerCase();
    wersje = wersje.filter((w) => w.artists[0].name.toLowerCase() === chciany);
  }
  return [...wersje].sort((a, b) => {
    const rokA = Number(a.album.release_date?.slice(0, 4));
    const rokB = Number(b.album.release_date?.slice(0, 4));
    if (!Number.isFinite(rokA) && !Number.isFinite(rokB)) return 0;
    if (!Number.isFinite(rokA)) return 1;
    if (!Number.isFinite(rokB)) return -1;
    return rokB - rokA;
  });
}

/** Wiersze wersji na E4 jako surowy HTML. */
function wierszeE4(html) {
  return html.match(/<div class="wersja[\s\S]*?<\/div>/g) ?? [];
}

/** Lata w kolejności, w jakiej stoją na ekranie. */
function lataNaEkranie(html) {
  return wierszeE4(html)
    .map((w) => w.match(/class="wersja__rok">(\d*)</)?.[1] ?? '')
    .map((r) => (r === '' ? null : Number(r)));
}

// ---------------------------------------------------------------------------

describe('F05-KA1 · siedem wersji tego samego wykonawcy — E4 pokazuje 5 od najnowszego roku', () => {
  it('oddaje 5 wersji w kolejności od najnowszej', async () => {
    // Dane startowe mają najwyżej 5 dostępnych wersji na utwór, a kryterium
    // mówi o siedmiu — dopisujemy przypadek, tak jak pozwala karta F00 punkt 3.
    const surowy = atrapa.dopiszUtwor({
      klucz: 'siedem-wersji',
      utwor: {
        id: 'tr-test-01', tytul: 'Siedem mostów', wykonawcy: ['Ola Wrona'], album: 'Mosty', rok: 2008,
      },
      wersje: [
        { tytul: 'Siedem mostów', wykonawcy: ['Ola Wrona'], album: 'Mosty (remaster)', rok: 2024, dostepny: true },
        { tytul: 'Siedem mostów - Live', wykonawcy: ['Ola Wrona'], album: 'Na żywo', rok: 2023, dostepny: true },
        { tytul: 'Siedem mostów', wykonawcy: ['Ola Wrona'], album: 'Największe', rok: 2022, dostepny: true },
        { tytul: 'Siedem mostów (Radio Edit)', wykonawcy: ['Ola Wrona'], album: 'Radio', rok: 2021, dostepny: true },
        { tytul: 'Siedem mostów', wykonawcy: ['Ola Wrona'], album: 'Mosty i rzeki', rok: 2019, dostepny: true },
        { tytul: 'Siedem mostów - Demo', wykonawcy: ['Ola Wrona'], album: 'Szkice', rok: 2015, dostepny: true },
        { tytul: 'Siedem mostów', wykonawcy: ['Ola Wrona'], album: 'Mosty (pierwsze wydanie)', rok: 2008, dostepny: true },
      ],
    });

    const utwor = naUtwor(surowy);
    const { wersje, tryb } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj });

    const oczekiwane = oczekiwaneWersje('siedem-wersji', { tenSamWykonawcaCo: 'Ola Wrona' });
    expect(oczekiwane.length).toBe(7);

    expect(wersje).toHaveLength(MAKS_WERSJI);
    expect(tryb).toBe(TRYB_DOPASOWANIA.TEN_SAM_WYKONAWCA);
    expect(wersje.map((w) => w.id)).toEqual(oczekiwane.slice(0, MAKS_WERSJI).map((w) => w.id));
  });

  it('E4 rysuje 5 wierszy, lata malejąco, nic nie jest zaznaczone (A1)', async () => {
    const surowy = atrapa.dopiszUtwor({
      klucz: 'siedem-wersji',
      utwor: { id: 'tr-test-01', tytul: 'Siedem mostów', wykonawcy: ['Ola Wrona'], album: 'Mosty', rok: 2008 },
      wersje: [2024, 2023, 2022, 2021, 2019, 2015, 2008].map((rok) => ({
        tytul: 'Siedem mostów', wykonawcy: ['Ola Wrona'], album: `Mosty ${rok}`, rok, dostepny: true,
      })),
    });
    const utwor = naUtwor(surowy);
    const { wersje, tryb } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj });

    const html = widokE4({
      playlista: { id: 'pl-poranek', nazwa: 'Poranek' },
      numer: 12,
      utwor,
      skad: 'e2',
      wersje,
      tryb,
    });

    expect(wierszeE4(html)).toHaveLength(5);
    expect(lataNaEkranie(html)).toEqual([2024, 2023, 2022, 2021, 2019]);
    expect(html).not.toContain('checked');
    expect(html).not.toContain(KOMUNIKAT_INNI_WYKONAWCY);
  });

  it('nagłówek mówi, co zastępujemy (karta F05, punkt 1)', async () => {
    const playlisty = await wczytane();
    const poranek = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(poranek, 12).utwor;

    const html = widokE4({ playlista: poranek, numer: 12, utwor, skad: 'e2', wersje: [], tryb: null });

    expect(html).toContain('Zastępujesz:');
    expect(html).toContain(utwor.tytul);
    expect(html).toContain(utwor.wykonawcy.join(', '));
    expect(html).toContain('playlista: Poranek, pozycja 12');
  });
});

describe('F05-KA2 · brak wersji tego wykonawcy — inni wykonawcy z ostrzeżeniem', () => {
  it('pokazuje wszystkie dostępne wersje innych wykonawców i komunikat', async () => {
    const playlisty = await wczytane();
    const trening = playlistaPoNazwie(playlisty, 'Trening');
    const utwor = pozycja(trening, 7).utwor;

    const { wersje, tryb } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj });

    // „Bieg na ósmą” nie ma w danych ani jednej wersji tego samego wykonawcy.
    const oczekiwane = oczekiwaneWersje('bieg-na-osma');
    expect(oczekiwaneWersje('bieg-na-osma', { tenSamWykonawcaCo: utwor.wykonawcy[0] })).toHaveLength(0);
    expect(oczekiwane).toHaveLength(3);

    expect(wersje.map((w) => w.id)).toEqual(oczekiwane.map((w) => w.id));
    expect(tryb).toBe(TRYB_DOPASOWANIA.INNY_WYKONAWCA);
    for (const wersja of wersje) {
      expect(czyTenSamWykonawca(wersja, utwor)).toBe(false);
    }

    const html = widokE4({ playlista: trening, numer: 7, utwor, skad: 'e2', wersje, tryb });
    expect(wierszeE4(html)).toHaveLength(oczekiwane.length);
    expect(html).toContain(KOMUNIKAT_INNI_WYKONAWCY);
    expect(html).toContain('komunikat--ostrzezenie');
    expect(html).toContain('role="status"');
  });

  it('tryb awaryjny to DRUGIE zapytanie i rusza tylko wtedy, gdy pierwsze nic nie dało (D6)', async () => {
    const playlisty = await wczytane();

    // Utwór z wersjami tego samego wykonawcy — jedno zapytanie wystarcza.
    const poranek = playlistaPoNazwie(playlisty, 'Poranek');
    await szukajZamiennikow({ utwor: pozycja(poranek, 4).utwor, konto: KONTO, odczekaj });
    const pierwszeSzukanie = zapytaniaSzukania();
    expect(pierwszeSzukanie).toHaveLength(1);
    expect(pierwszeSzukanie[0].parametry.q).toContain('artist:');

    // Utwór bez takich wersji — dochodzi drugie zapytanie, już bez `artist:`.
    const trening = playlistaPoNazwie(playlisty, 'Trening');
    await szukajZamiennikow({ utwor: pozycja(trening, 7).utwor, konto: KONTO, odczekaj });
    const drugieSzukanie = zapytaniaSzukania().slice(1);
    expect(drugieSzukanie).toHaveLength(2);
    expect(drugieSzukanie[0].parametry.q).toContain('artist:');
    expect(drugieSzukanie[1].parametry.q).not.toContain('artist:');
  });

  it('album, rok i wykonawca są widoczne przy każdej wersji (A13, R5)', async () => {
    const playlisty = await wczytane();
    const trening = playlistaPoNazwie(playlisty, 'Trening');
    const utwor = pozycja(trening, 7).utwor;
    const { wersje, tryb } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj });

    const html = widokE4({ playlista: trening, numer: 7, utwor, skad: 'e2', wersje, tryb });

    for (const wersja of wersje) {
      expect(html).toContain(wersja.album);
      expect(html).toContain(String(wersja.rok));
      expect(html).toContain(wersja.wykonawcy.join(', '));
    }
  });
});

describe('F05-KA3 · niedostępne wersje i sam niedostępny utwór nie trafiają na listę', () => {
  it('odfiltrowuje wersję, która nie jest dostępna w kraju konta', async () => {
    const playlisty = await wczytane();
    const poranek = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(poranek, 4).utwor;

    const { wersje } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj });

    const niedostepne = (dane.wersje['ostatni-deszcz'] ?? []).filter((w) => w.is_playable === false);
    expect(niedostepne.length).toBeGreaterThan(0);

    for (const wersja of wersje) expect(wersja.dostepny).toBe(true);
    for (const zla of niedostepne) {
      expect(wersje.some((w) => w.id === zla.id)).toBe(false);
    }
  });

  it('nie proponuje tego samego utworu, który zamieniamy', async () => {
    const playlisty = await wczytane();
    const poranek = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(poranek, 4).utwor;

    // Wyszukiwanie na prawdziwym koncie potrafi zwrócić sam zamieniany utwór.
    // Wstawiamy go do wyników atrapy — z tym samym adresem, ale jako dostępny.
    const jakoDostepny = { ...dane.playlisty[0]._pozycje[3].track, is_playable: true };
    delete jakoDostepny.restrictions;
    dane.wersje['ostatni-deszcz'].push(jakoDostepny);

    const { wersje } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj });

    expect(jakoDostepny.uri).toBe(utwor.adres);
    expect(wersje.some((w) => w.adres === utwor.adres)).toBe(false);
  });

  it('nic nie zapisuje w Spotify (karta F05, „Dane”)', async () => {
    const playlisty = await wczytane();
    const poranek = playlistaPoNazwie(playlisty, 'Poranek');

    await szukajZamiennikow({ utwor: pozycja(poranek, 4).utwor, konto: KONTO, odczekaj });

    expect(atrapa.zapisy).toHaveLength(0);
  });
});

describe('F05-KA4 · dopiski i wielkość liter nie wpływają na dopasowanie (A3)', () => {
  it('„Ostatni deszcz - Remastered 2011” pasuje do „Ostatni deszcz (Live)”, a „Ostatni deszczyk” nie', () => {
    const zamieniany = 'Ostatni deszcz - Remastered 2011';

    expect(tytulBazowy(zamieniany)).toBe('ostatni deszcz');
    expect(czyTenSamTytul(zamieniany, 'Ostatni deszcz (Live)')).toBe(true);
    expect(czyTenSamTytul(zamieniany, 'OSTATNI DESZCZ')).toBe(true);
    expect(czyTenSamTytul(zamieniany, 'Ostatni deszcz - Radio Edit')).toBe(true);
    expect(czyTenSamTytul(zamieniany, 'Ostatni deszczyk')).toBe(false);
  });

  it('wersja o innym tytule nie wchodzi na listę, nawet gdy ją zwróci wyszukiwanie', async () => {
    // Dokładnie przypadek z kryterium: zamieniany utwór ma dopisek
    // „- Remastered 2011”, a wyszukiwanie zwraca wersję z nawiasem „(Live)”
    // i utwór o podobnym, ale INNYM tytule. Podmieniamy listę wersji dla
    // „Ostatniego deszczu” w atrapie, żeby zostały tylko te dwa wyniki.
    dane.wersje['ostatni-deszcz'] = [
      utworAtrapy({ id: 'tr-ka4-live', tytul: 'Ostatni deszcz (Live)', wykonawcy: ['Ola Wrona'], album: 'Na żywo', rok: 2013 }),
      utworAtrapy({ id: 'tr-ka4-inny', tytul: 'Ostatni deszczyk', wykonawcy: ['Ola Wrona'], album: 'Dla dzieci', rok: 2014 }),
    ];

    const zamieniany = naUtwor(utworAtrapy({
      id: 'tr-ka4-zrodlo',
      tytul: 'Ostatni deszcz - Remastered 2011',
      wykonawcy: ['Ola Wrona'],
      album: 'Okna',
      rok: 2011,
      dostepny: false,
    }));

    const { wersje } = await szukajZamiennikow({ utwor: zamieniany, konto: KONTO, odczekaj });

    expect(wersje.map((w) => w.tytul)).toEqual(['Ostatni deszcz (Live)']);
  });

  it('za tego samego wykonawcę uznajemy zgodność PIERWSZEGO wykonawcy (A3)', () => {
    const zamieniany = { wykonawcy: ['Ola Wrona', 'Jan Brzoza'] };
    expect(czyTenSamWykonawca({ wykonawcy: ['Ola Wrona', 'Kwartet Mgła'] }, zamieniany)).toBe(true);
    expect(czyTenSamWykonawca({ wykonawcy: ['ola wrona'] }, zamieniany)).toBe(true);
    expect(czyTenSamWykonawca({ wykonawcy: ['Jan Brzoza', 'Ola Wrona'] }, zamieniany)).toBe(false);
  });
});

describe('F05-KA5 · brak jakiejkolwiek wersji', () => {
  it('pokazuje komunikat, nie ma „Zapisz”, a „Wróć” prowadzi na ekran źródłowy', async () => {
    const surowy = atrapa.dopiszUtwor({
      klucz: 'bez-wersji',
      utwor: { id: 'tr-test-03', tytul: 'Nic nie zostało', wykonawcy: ['Cisza'], album: 'Pustka', rok: 2012 },
      wersje: [],
    });
    const utwor = naUtwor(surowy);

    const { wersje, tryb } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj });
    expect(wersje).toHaveLength(0);
    expect(tryb).toBeNull();

    const zE2 = widokE4({
      playlista: { id: 'pl-poranek', nazwa: 'Poranek' }, numer: 12, utwor, skad: 'e2', wersje, tryb,
    });
    expect(zE2).toContain(KOMUNIKAT_BRAK_WERSJI);
    expect(zE2).not.toContain('data-akcja="zapisz-zamiane"');
    const powrotE2 = zE2.match(/<a class="przycisk[\s\S]*?<\/a>/)?.[0] ?? '';
    expect(powrotE2).toContain('Wróć');
    expect(powrotE2).toContain('data-akcja="wroc"');
    expect(zE2).toContain('href="#playlista/pl-poranek"');

    const zE3 = widokE4({
      playlista: { id: 'pl-poranek', nazwa: 'Poranek' }, numer: 12, utwor, skad: 'e3', wersje, tryb,
    });
    expect(zE3).toContain('href="#niedostepne"');
  });

  it('próbuje obu zapytań, zanim powie, że nie ma wersji (D5, D6)', async () => {
    const surowy = atrapa.dopiszUtwor({
      klucz: 'bez-wersji',
      utwor: { id: 'tr-test-03', tytul: 'Nic nie zostało', wykonawcy: ['Cisza'], album: 'Pustka', rok: 2012 },
      wersje: [],
    });

    await szukajZamiennikow({ utwor: naUtwor(surowy), konto: KONTO, odczekaj });

    expect(zapytaniaSzukania()).toHaveLength(2);
  });
});

describe('F05-KA6 · atrybucja Spotify', () => {
  /**
   * Do 28.11.2026 ten test wymagał linku „PLAY ON SPOTIFY” w każdym wierszu.
   * Właściciel usunął link (plan D37f, polecenie P1 przy przebudowie E4 pod
   * prototyp v5) — atrybucją na E4 zostaje logo Spotify w stopce (test
   * niżej). Oczekiwany wynik zmieniony za zgodą właściciela, nie po to,
   * żeby test przeszedł.
   */
  it('wiersze wersji nie mają linku „PLAY ON SPOTIFY” (D37f)', async () => {
    const playlisty = await wczytane();
    const poranek = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(poranek, 4).utwor;
    const { wersje, tryb } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj });

    const html = widokE4({ playlista: poranek, numer: 4, utwor, skad: 'e2', wersje, tryb });
    const wiersze = wierszeE4(html);

    expect(wiersze.length).toBe(wersje.length);
    expect(html).not.toContain('PLAY ON SPOTIFY');
    for (const wiersz of wiersze) {
      expect(wiersz).not.toContain('open.spotify.com');
      expect(wiersz).not.toContain('<a ');
    }
  });

  it('w stopce E4 jest pełne logo Spotify razem z dopiskiem z A16', async () => {
    const playlisty = await wczytane();
    const poranek = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(poranek, 4).utwor;
    const { wersje, tryb } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj });

    const html = widokE4({ playlista: poranek, numer: 4, utwor, skad: 'e2', wersje, tryb });
    const logo = html.match(/<img class="stopka__logo"[^>]*>/)?.[0] ?? '';

    expect(logo).toContain(LOGO_SPOTIFY.adres);
    expect(logo).toContain('alt="Spotify"');
    expect(Number(logo.match(/width="(\d+)"/)?.[1])).toBeGreaterThanOrEqual(70);
    expect(html).toContain('Nieoficjalne narzędzie, niezwiązane ze Spotify');
  });
});

describe('F05 · wybór wersji i przyciski (karta F05, punkty 4–5)', () => {
  it('„Zapisz” jest nieaktywny bez wyboru i ma podpowiedź', async () => {
    const playlisty = await wczytane();
    const poranek = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(poranek, 4).utwor;
    const { wersje, tryb } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj });

    const html = widokE4({ playlista: poranek, numer: 4, utwor, skad: 'e2', wersje, tryb });
    const zapisz = html.match(/<button[^>]*data-akcja="zapisz-zamiane"[^>]*>/)?.[0] ?? '';

    expect(zapisz).toContain('disabled');
    expect(html).toContain(PODPOWIEDZ_WYBORU);
  });

  it('po wyborze wersji „Zapisz” jest aktywny, a podpowiedź znika', async () => {
    const playlisty = await wczytane();
    const poranek = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(poranek, 4).utwor;
    const { wersje, tryb } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj });
    const wybrana = kluczWersji(wersje[0]);

    const html = widokE4({ playlista: poranek, numer: 4, utwor, skad: 'e2', wersje, tryb, wybrana });
    const zapisz = html.match(/<button[^>]*data-akcja="zapisz-zamiane"[^>]*>/)?.[0] ?? '';

    expect(zapisz).not.toContain('disabled');
    expect(html).not.toContain(PODPOWIEDZ_WYBORU);
    expect(html).toContain('wersja--wybrana');
    // Zaznaczony jest dokładnie jeden wiersz.
    expect(html.match(/checked/g)).toHaveLength(1);
  });

  it('„Anuluj” wraca na ekran, z którego przyszedł użytkownik (punkt 5)', async () => {
    const playlisty = await wczytane();
    const poranek = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(poranek, 4).utwor;
    const { wersje, tryb } = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj });

    const zE2 = widokE4({ playlista: poranek, numer: 4, utwor, skad: 'e2', wersje, tryb });
    expect(zE2).toContain('Anuluj');
    expect(zE2).toContain('href="#playlista/pl-poranek"');

    const zE3 = widokE4({ playlista: poranek, numer: 4, utwor, skad: 'e3', wersje, tryb });
    expect(zE3).toContain('href="#niedostepne"');
  });

  it('ścieżka nawigacji ma oba warianty (F03-KA3, F03-KA6)', async () => {
    const playlisty = await wczytane();
    const poranek = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(poranek, 4).utwor;

    const tekstSciezki = (html) => (html.match(/<nav[\s\S]*?<\/nav>/)?.[0] ?? '')
      .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

    expect(tekstSciezki(widokE4({ playlista: poranek, numer: 4, utwor, skad: 'e2' })))
      .toBe('Playlisty › Poranek › Wybierz zamiennik');
    expect(tekstSciezki(widokE4({ playlista: poranek, numer: 4, utwor, skad: 'e3' })))
      .toBe('Playlisty › Utwory niedostępne › Wybierz zamiennik');
  });
});

describe('F05 · przypadki brzegowe z karty', () => {
  it('wersja bez roku wydania stoi na końcu listy', async () => {
    const surowy = atrapa.dopiszUtwor({
      klucz: 'bez-roku',
      utwor: { id: 'tr-test-04', tytul: 'Dawno temu', wykonawcy: ['Stary Las'], album: 'Las', rok: 2000 },
      wersje: [
        { tytul: 'Dawno temu', wykonawcy: ['Stary Las'], album: 'Bez daty', rok: null, dostepny: true },
        { tytul: 'Dawno temu - Live', wykonawcy: ['Stary Las'], album: 'Na żywo', rok: 2018, dostepny: true },
        { tytul: 'Dawno temu', wykonawcy: ['Stary Las'], album: 'Reedycja', rok: 2021, dostepny: true },
      ],
    });

    const { wersje } = await szukajZamiennikow({ utwor: naUtwor(surowy), konto: KONTO, odczekaj });

    expect(wersje.map((w) => w.rok)).toEqual([2021, 2018, null]);
    expect(wersje.at(-1).album).toBe('Bez daty');
  });

  it('pobiera kolejną stronę, gdy na pierwszej nie ma dostępnych wersji (R4)', async () => {
    const wersje = [];
    for (let nr = 1; nr <= 10; nr += 1) {
      wersje.push({ tytul: 'Długa lista', wykonawcy: ['Wielu'], album: `Zła ${nr}`, rok: 2000 + nr, dostepny: false });
    }
    for (let nr = 1; nr <= 3; nr += 1) {
      wersje.push({ tytul: 'Długa lista', wykonawcy: ['Wielu'], album: `Dobra ${nr}`, rok: 2010 + nr, dostepny: true });
    }
    const surowy = atrapa.dopiszUtwor({
      klucz: 'dwie-strony',
      utwor: { id: 'tr-test-05', tytul: 'Długa lista', wykonawcy: ['Wielu'], album: 'Lista', rok: 1999 },
      wersje,
    });

    const wynik = await szukajZamiennikow({ utwor: naUtwor(surowy), konto: KONTO, odczekaj });

    expect(wynik.wersje).toHaveLength(3);
    const szukania = zapytaniaSzukania();
    expect(szukania).toHaveLength(2);
    expect(szukania[0].parametry.offset).toBe('0');
    expect(szukania[1].parametry.offset).toBe('10');
    expect(szukania[0].parametry.limit).toBe('10');
  });

  it('nie wychodzi poza 3 strony na zapytanie, czyli 6 zapytań na wejście (D5, D6)', async () => {
    const wersje = [];
    for (let nr = 1; nr <= 40; nr += 1) {
      wersje.push({ tytul: 'Same niedostępne', wykonawcy: ['Nikt'], album: `Nic ${nr}`, rok: 2000, dostepny: false });
    }
    const surowy = atrapa.dopiszUtwor({
      klucz: 'trzy-strony',
      utwor: { id: 'tr-test-06', tytul: 'Same niedostępne', wykonawcy: ['Nikt'], album: 'Nic', rok: 1999 },
      wersje,
    });

    const wynik = await szukajZamiennikow({ utwor: naUtwor(surowy), konto: KONTO, odczekaj });

    expect(wynik.wersje).toHaveLength(0);
    expect(zapytaniaSzukania()).toHaveLength(MAKS_STRON * 2);
  });

  it('„za dużo zapytań” (429) czeka tyle, ile każe Spotify, i szuka dalej', async () => {
    const playlisty = await wczytane();
    const poranek = playlistaPoNazwie(playlisty, 'Poranek');
    atrapa.scenariusz('za-duzo-zapytan', { razy: 1, sciezka: '/v1/search' });

    const { wersje } = await szukajZamiennikow({
      utwor: pozycja(poranek, 4).utwor, konto: KONTO, odczekaj,
    });

    // Atrapa odpowiada nagłówkiem „retry-after: 3” — czekamy dokładnie tyle.
    expect(odczekaj).toHaveBeenCalledWith(3000);
    expect(wersje.length).toBeGreaterThan(0);
  });

  it('uparte 429 kończy się błędem z komunikatem bez danych konta i utworu (N3)', async () => {
    const playlisty = await wczytane();
    const poranek = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(poranek, 4).utwor;
    atrapa.scenariusz('za-duzo-zapytan', { razy: 3, sciezka: '/v1/search' });

    const powod = await szukajZamiennikow({ utwor, konto: KONTO, odczekaj }).catch((p) => p);

    expect(powod).toBeInstanceOf(Error);
    expect(powod.message).not.toContain(TOKEN);
    expect(powod.message).not.toContain(utwor.tytul);
    expect(powod.message).not.toContain('429');
    expect(atrapa.zapisy).toHaveLength(0);
  });

  it('zapytanie zawiera tylko tytuł i wykonawcę oraz `market` (ochrona danych P0, D3, D5)', async () => {
    const playlisty = await wczytane();
    const poranek = playlistaPoNazwie(playlisty, 'Poranek');
    const utwor = pozycja(poranek, 4).utwor;

    await szukajZamiennikow({ utwor, konto: KONTO, odczekaj });

    const [szukanie] = zapytaniaSzukania();
    expect(szukanie.parametry.market).toBe('PL');
    expect(szukanie.parametry.type).toBe('track');
    expect(szukanie.parametry.q).toContain(utwor.tytul.toLowerCase());
    expect(szukanie.parametry.q).toContain(utwor.wykonawcy[0]);
    // Token jedzie wyłącznie w nagłówku (N3) — nie ma go w parametrach adresu.
    expect(JSON.stringify(szukanie.parametry)).not.toContain(TOKEN);
    expect(atrapa.odrzuconeAdresy).toHaveLength(0);
    expect(atrapa.bezTokenu).toHaveLength(0);
  });

  it('powtórzony utwór na dwóch pozycjach daje te same wersje (DEC-20)', async () => {
    const playlisty = await wczytane();
    const podroze = playlistaPoNazwie(playlisty, 'Podróże');

    const z15 = await szukajZamiennikow({ utwor: pozycja(podroze, 15).utwor, konto: KONTO, odczekaj });
    const z25 = await szukajZamiennikow({ utwor: pozycja(podroze, 25).utwor, konto: KONTO, odczekaj });

    expect(z15.wersje.map((w) => w.id)).toEqual(z25.wersje.map((w) => w.id));
    expect(z15.tryb).toBe(TRYB_DOPASOWANIA.INNY_WYKONAWCA);
  });
});
