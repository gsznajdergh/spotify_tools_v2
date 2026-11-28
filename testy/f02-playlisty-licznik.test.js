/**
 * Karta F02 — playlisty i licznik niedostępnych.
 *
 * Kryteria akceptacji w tym pliku: F02-KA1, F02-KA2, F02-KA3, F02-KA4.
 * F02-KA5 sprawdza się ręcznie na prawdziwym koncie (karta F02, „Jak sprawdzić
 * ręcznie”, krok 3).
 *
 * Liczby nie są wpisane w test: licznik oczekiwany w F02-KA1 wyliczamy z danych
 * startowych atrapy (docs/plan.md, sekcja 6 i P9). Reguła w `oczekiwanyLicznik`
 * jest napisana osobno od kodu aplikacji — gdyby test wołał funkcję z
 * `dostepnosc.js`, sprawdzałby sam siebie.
 *
 * Wszystko idzie przez atrapę Spotify; żadne zapytanie nie wychodzi poza nią
 * (F00-KA4, N3). Czekanie po 429 jest wstrzykiwane, więc testy nie trwają
 * sekund.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { wlaczAtrape } from '../src/atrapa/fetch.js';
import { daneStartowe, niedostepnyUtwor, utwor } from '../src/atrapa/dane-startowe.js';
import { ustawToken, zapomnijToken } from '../src/spotify/zapytania.js';
import {
  LIMIT_STRONY,
  POLA_POZYCJI,
  czyTrwaWczytywanie,
  market,
  wczytajPlaylisty,
  wczytajPozycje,
  wczytajWszystko,
} from '../src/spotify/playlisty.js';
import {
  RODZAJ_POZYCJI,
  czyLiczySieDoLicznika,
  czyNiedostepny,
  naPozycje,
  utworPozycji,
  licznikNiedostepnych,
  niedostepnePozycje,
  rodzajPozycji,
} from '../src/spotify/dostepnosc.js';
import {
  widokE1,
  czyPokazacPrzyFiltrze,
  iloscUtworow,
  liczbaNiedostepnych,
  liczbaUtworow,
  odmianaPlaylist,
} from '../src/widoki/e1.js';
import { FILTR_E1_DOMYSLNIE } from '../src/main.js';

const TOKEN = 'atrapa-token-dostepu';

let atrapa;
/** Czekanie po 429 — w testach bez prawdziwej zwłoki (F02-KA4). */
let odczekaj;

function wlacz(dane = daneStartowe(), uzytkownik = 'uzytkownik-a') {
  atrapa = wlaczAtrape({ uzytkownik, dane });
  return dane;
}

/**
 * Licznik wyliczony z surowych danych atrapy, regułą z karty F02:
 * pozycje z utworem niedostępnym na playlistach, które użytkownik może
 * edytować, bez plików lokalnych i odcinków podcastów (A2, A8).
 *
 * Po karcie F09 do licznika wejdą także Polubione utwory i ta sama reguła
 * obejmie `dane.polubione` — wtedy wynik urośnie z 12 na 14 bez podmieniania
 * oczekiwanej liczby w teście (F09-KA1).
 */
function oczekiwanyLicznik(dane, uzytkownik = 'uzytkownik-a') {
  let licznik = 0;
  for (const id of dane.biblioteka[uzytkownik] ?? []) {
    const playlista = dane.playlisty.find((p) => p.id === id);
    const mozliwaEdycja = playlista.owner.id === uzytkownik || playlista.collaborative === true;
    if (!mozliwaEdycja) continue;
    for (const pozycja of playlista._pozycje) {
      if (pozycja.is_local === true) continue;
      if (pozycja.track?.type === 'episode') continue;
      if (pozycja.track?.is_playable === false) licznik += 1;
    }
  }
  return licznik;
}

/** Zapytania o pozycje playlist, które atrapa obsłużyła. */
function zapytaniaOPozycje() {
  return atrapa.zapytania.filter((z) => z.sciezka.endsWith('/items') && z.metoda === 'GET');
}

beforeEach(() => {
  odczekaj = vi.fn(async () => {});
  ustawToken(TOKEN);
});

afterEach(() => {
  atrapa?.wylacz();
  atrapa = null;
  zapomnijToken();
});

// ---------------------------------------------------------------------------

describe('F02-KA1 · licznik na danych startowych z F00', () => {
  it('liczy pozycje niedostępne z playlist do edycji', async () => {
    const dane = wlacz();
    const wynik = await wczytajWszystko({ odczekaj });

    expect(wynik.blad).toBeNull();
    expect(wynik.licznik).toBe(oczekiwanyLicznik(dane));
    expect(wynik.licznik).toBeGreaterThan(0);
  });

  it('powtórzony utwór liczy się tyle razy, ile razy stoi na playliście (DEC-20)', async () => {
    wlacz();
    const { playlisty, licznik } = await wczytajWszystko({ odczekaj });

    const podroze = playlisty.find((p) => p.id === 'pl-podroze');
    const niedostepne = niedostepnePozycje(podroze);
    const adresy = new Set(niedostepne.map((p) => p.utwor.adres));

    // Dwie pozycje, jeden utwór: licznik na E1 liczy pozycje, E3 pokaże jeden
    // wiersz (F03-KA4).
    expect(niedostepne).toHaveLength(2);
    expect(adresy.size).toBe(1);
    expect(niedostepne.map((p) => p.numer)).toEqual([15, 25]);
    expect(licznik).toBe(licznikNiedostepnych(playlisty));
  });

  it('E1 pokazuje tylko playlisty do edycji; cudzej obserwowanej nie ma wcale', async () => {
    // Decyzja właściciela z 25.11.2026 (docs/plan.md 2.16) zastępuje
    // pokazywanie cudzych playlist z dopiskiem z A2.
    const dane = wlacz();
    const { playlisty, licznik } = await wczytajWszystko({ odczekaj });

    expect(playlisty.every((p) => p.mozliwaEdycja)).toBe(true);
    expect(playlisty.some((p) => p.id === dane.obserwowanaId)).toBe(false);
    // Nie pytamy o jej utwory — i tak nie da się ich odczytać (A2, N5).
    expect(zapytaniaOPozycje().some((z) => z.sciezka.includes(dane.obserwowanaId))).toBe(false);

    const html = widokE1({ playlisty, licznik });
    expect(html).not.toContain('Playlista innej osoby');
    expect((html.match(/data-playlista="/g) ?? [])).toHaveLength(playlisty.length);
  });

  it('własna playlista publiczna zostaje na E1 — publiczna też jest do edycji', async () => {
    const dane = daneStartowe();
    // Ta sama playlista, tylko udostępniona publicznie: właściciel się nie zmienia.
    dane.playlisty.find((p) => p.id === 'pl-poranek').public = true;
    wlacz(dane);

    const { playlisty, licznik } = await wczytajWszystko({ odczekaj });
    const poranek = playlisty.find((p) => p.id === 'pl-poranek');

    expect(poranek).toBeDefined();
    expect(poranek.mozliwaEdycja).toBe(true);
    expect(niedostepnePozycje(poranek).length).toBeGreaterThan(0);
    expect(licznik).toBe(oczekiwanyLicznik(dane));
  });

  it('cudza playlista współtworzona zostaje na E1 — da się ją poprawić (A2, D10)', async () => {
    const dane = daneStartowe();
    const cudza = dane.playlisty.find((p) => p.id === dane.obserwowanaId);
    cudza.collaborative = true;
    cudza.items = { total: 0 };
    cudza._utworyDoOdczytu = true;
    wlacz(dane);

    const { playlisty } = await wczytajWszystko({ odczekaj });
    expect(playlisty.some((p) => p.id === dane.obserwowanaId)).toBe(true);
  });

  it('postęp liczy tylko playlisty do edycji', async () => {
    const dane = wlacz();
    const doEdycji = (dane.biblioteka['uzytkownik-a'] ?? [])
      .map((id) => dane.playlisty.find((p) => p.id === id))
      .filter((p) => p.owner.id === 'uzytkownik-a' || p.collaborative === true);

    const kroki = [];
    await wczytajWszystko({ odczekaj, naPostep: (p) => kroki.push(p) });

    expect(kroki.at(-1).wszystkie).toBe(doEdycji.length);
    expect(kroki.at(-1).sprawdzone).toBe(doEdycji.length);
  });

  it('przycisk na E1 pokazuje licznik, a jego dostępna nazwa zawiera liczbę', async () => {
    wlacz();
    const { playlisty, licznik } = await wczytajWszystko({ odczekaj });
    const html = widokE1({ playlisty, licznik });

    expect(html).toContain('Utwory niedostępne');
    expect(html).toContain(`aria-label="Utwory niedostępne: ${licznik}"`);
    expect(html).toContain(`<span class="licznik" aria-hidden="true">${licznik}</span>`);
  });

  it('każdy odczyt utworów podaje market z kraju konta i obcina pola (D3, D11)', async () => {
    wlacz();
    const { konto } = await wczytajWszystko({ odczekaj });

    expect(market(konto)).toBe(konto.kraj);
    expect(zapytaniaOPozycje().length).toBeGreaterThan(0);
    for (const zapytanie of zapytaniaOPozycje()) {
      expect(zapytanie.parametry.market).toBe(konto.kraj);
      expect(zapytanie.parametry.fields).toContain('is_playable');
      expect(Number(zapytanie.parametry.limit)).toBe(LIMIT_STRONY);
    }
  });

  it('nie pyta o pojedyncze utwory — wszystko bierze z odpowiedzi playlisty (D11)', async () => {
    wlacz();
    await wczytajWszystko({ odczekaj });

    for (const zapytanie of atrapa.zapytania) {
      expect(zapytanie.sciezka).not.toMatch(/^\/v1\/tracks/);
      expect(zapytanie.sciezka).not.toMatch(/^\/v1\/albums/);
    }
    expect(atrapa.odrzuconeAdresy).toEqual([]);
  });

  it('wskaźnik postępu liczy playlisty i dochodzi do końca (A6, D12)', async () => {
    wlacz();
    const kroki = [];
    const { playlisty } = await wczytajWszystko({
      odczekaj,
      naPostep: ({ sprawdzone, wszystkie }) => { kroki.push({ sprawdzone, wszystkie }); },
    });

    expect(kroki.length).toBeGreaterThan(1);
    for (const krok of kroki) expect(krok.wszystkie).toBe(playlisty.length);
    expect(kroki.at(-1).sprawdzone).toBe(playlisty.length);
    // Postęp tylko rośnie.
    for (let nr = 1; nr < kroki.length; nr += 1) {
      expect(kroki[nr].sprawdzone).toBeGreaterThanOrEqual(kroki[nr - 1].sprawdzone);
    }
  });

  it('postęp na E1 brzmi „Sprawdzono X z Y playlist” i ma pasek', () => {
    const html = widokE1({ playlisty: [], wczytywanie: { sprawdzone: 12, wszystkie: 40 } });
    expect(html).toContain('Sprawdzono 12 z 40 playlist');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="12"');
    expect(html).toContain('aria-valuemax="40"');
    expect(odmianaPlaylist(1)).toBe('playlisty');
    expect(odmianaPlaylist(40)).toBe('playlist');
  });

  it('E1 ma ścieżkę nawigacji „Playlisty” (karta F02 punkt 2, W2)', () => {
    const html = widokE1({ playlisty: [] });
    expect(html).toContain('aria-label="Ścieżka nawigacji"');
    expect(html).toContain('aria-current="page"');
  });
});

// ---------------------------------------------------------------------------

describe('F02-KA2 · playlista z 501 utworami (stronicowanie)', () => {
  const ILE = 501;

  function daneZDuzaPlaylista() {
    const dane = daneStartowe();
    const pozycje = [];
    for (let numer = 1; numer <= ILE; numer += 1) {
      const track = numer === ILE
        ? niedostepnyUtwor('zimna-woda')
        : utwor({
          id: `tr-duza-${numer}`,
          tytul: `Pozycja ${numer}`,
          wykonawcy: ['Ola Wrona'],
          album: 'Okna',
          rok: 2011,
          dostepny: true,
        });
      pozycje.push({ added_at: '2026-03-01T09:00:00Z', is_local: false, track });
    }

    dane.playlisty.push({
      id: 'pl-duza',
      name: 'Duża playlista',
      owner: { id: 'uzytkownik-a', display_name: 'Użytkownik A' },
      collaborative: false,
      public: false,
      snapshot_id: 'v-pl-duza-0001',
      items: { total: ILE },
      _pozycje: pozycje,
      _utworyDoOdczytu: true,
    });
    // Tylko ta playlista w bibliotece — test sprawdza samo stronicowanie.
    dane.biblioteka['uzytkownik-a'] = ['pl-duza'];
    return dane;
  }

  it('wczytuje wszystkie 501 pozycji i liczy niedostępną na pozycji 501', async () => {
    const dane = wlacz(daneZDuzaPlaylista());
    const wynik = await wczytajWszystko({ odczekaj });

    const duza = wynik.playlisty.find((p) => p.id === 'pl-duza');
    expect(duza.pozycje).toHaveLength(ILE);
    expect(duza.pozycje.at(-1).numer).toBe(ILE);
    expect(duza.pozycje.at(-1).utwor.dostepny).toBe(false);

    const niedostepne = niedostepnePozycje(duza);
    expect(niedostepne.map((p) => p.numer)).toEqual([ILE]);
    expect(wynik.licznik).toBe(oczekiwanyLicznik(dane));
    expect(wynik.licznik).toBe(1);
  });

  it('bierze kolejne strony po 50, a nie jedną wielką', async () => {
    wlacz(daneZDuzaPlaylista());
    await wczytajPozycje('pl-duza', { konto: { kraj: 'PL' }, odczekaj });

    const strony = zapytaniaOPozycje();
    expect(strony).toHaveLength(Math.ceil(ILE / LIMIT_STRONY));
    expect(strony.map((z) => Number(z.parametry.offset))).toEqual(
      strony.map((_, nr) => nr * LIMIT_STRONY),
    );
  });
});

// ---------------------------------------------------------------------------

describe('F02-KA3 · konto bez playlist', () => {
  it('licznik 0 i stan pusty „Nie masz jeszcze playlist.”', async () => {
    const dane = daneStartowe();
    dane.biblioteka['uzytkownik-a'] = [];
    wlacz(dane);

    const wynik = await wczytajWszystko({ odczekaj });
    expect(wynik.playlisty).toEqual([]);
    expect(wynik.licznik).toBe(0);
    expect(wynik.blad).toBeNull();

    const html = widokE1({ playlisty: wynik.playlisty, licznik: wynik.licznik });
    expect(html).toContain('Nie masz jeszcze playlist.');
    expect(html).toContain('aria-label="Utwory niedostępne: 0"');
  });

  it('w trakcie wczytywania stan pusty się nie pokazuje — są skeletony', () => {
    const html = widokE1({ playlisty: [], wczytywanie: { sprawdzone: 0, wszystkie: 0 } });
    expect(html).not.toContain('Nie masz jeszcze playlist.');
    expect(html).toContain('karta--szkielet');
    expect(html).toContain('skeleton');
  });
});

// ---------------------------------------------------------------------------

describe('F02-KA4 · za dużo zapytań (429)', () => {
  it('czeka wskazany czas i wczytuje dalej', async () => {
    const dane = wlacz();
    atrapa.scenariusz('za-duzo-zapytan', { razy: 1, playlista: 'pl-poranek' });

    const wynik = await wczytajWszystko({ odczekaj });

    expect(wynik.blad).toBeNull();
    expect(wynik.licznik).toBe(oczekiwanyLicznik(dane));
    // Atrapa odpowiada nagłówkiem „retry-after: 3” — czekamy dokładnie tyle.
    expect(odczekaj).toHaveBeenCalledWith(3000);
  });

  it('po 3 nieudanych próbach dla tej samej playlisty pokazuje komunikat z „Spróbuj ponownie”', async () => {
    wlacz();
    atrapa.scenariusz('za-duzo-zapytan', { razy: 3, playlista: 'pl-poranek' });

    const wynik = await wczytajWszystko({ odczekaj });

    expect(wynik.blad).not.toBeNull();
    expect(wynik.blad.ponowienie).toBe(true);
    // Trzy próby tego samego zapytania: pierwsza i dwa ponowienia.
    const proby = zapytaniaOPozycje().filter((z) => z.sciezka.includes('pl-poranek'));
    expect(proby).toHaveLength(3);

    const html = widokE1({ playlisty: wynik.playlisty, licznik: wynik.licznik, blad: wynik.blad });
    expect(html).toContain('Spróbuj ponownie');
    expect(html).toContain('komunikat--blad');
    expect(html).toContain('role="alert"');
  });

  it('playlisty wczytane przed błędem zostają', async () => {
    wlacz();
    atrapa.scenariusz('za-duzo-zapytan', { razy: 3, playlista: 'pl-poranek' });

    const wynik = await wczytajWszystko({ odczekaj });

    expect(wynik.playlisty.length).toBeGreaterThan(0);
    expect(wynik.playlisty.some((p) => p.wczytana)).toBe(true);
    expect(wynik.playlisty.some((p) => p.pozycje.length > 0)).toBe(true);
  });

  it('komunikat błędu nie zawiera nazw playlist ani utworów (ochrona danych P0)', async () => {
    const dane = wlacz();
    atrapa.scenariusz('za-duzo-zapytan', { razy: 3, playlista: 'pl-poranek' });

    const wynik = await wczytajWszystko({ odczekaj });

    const nazwy = dane.playlisty.map((p) => p.name);
    for (const nazwa of nazwy) expect(wynik.blad.komunikat).not.toContain(nazwa);
    expect(wynik.blad.komunikat).not.toContain(TOKEN);
    expect(wynik.blad.komunikat).not.toContain('429');
  });

  it('wyczerpany przydział zapytań przerywa wczytywanie z komunikatem', async () => {
    wlacz();
    atrapa.scenariusz('przydzial-wyczerpany', { playlista: 'pl-poranek' });

    const wynik = await wczytajWszystko({ odczekaj });

    expect(wynik.blad).not.toBeNull();
    expect(wynik.blad.komunikat).toContain('limit zapytań');
    // Przy wyczerpanym przydziale ponawianie nic nie da (docs/plan.md 2.6).
    const proby = zapytaniaOPozycje().filter((z) => z.sciezka.includes('pl-poranek'));
    expect(proby).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------

describe('F02 · przypadki brzegowe z karty', () => {
  it('brak połączenia: komunikat z sekcji 9 i „Spróbuj ponownie”', async () => {
    wlacz();
    atrapa.scenariusz('brak-polaczenia', { playlista: 'pl-poranek' });

    const wynik = await wczytajWszystko({ odczekaj });

    expect(wynik.blad.komunikat).toBe('Brak połączenia ze Spotify. Sprawdź internet i spróbuj ponownie.');
    expect(wynik.blad.ponowienie).toBe(true);
    // Nic nie jest zapisywane: żadnego zapytania zmieniającego dane.
    expect(atrapa.zapisy).toEqual([]);
  });

  it('gdy Spotify odmówi odczytu WSZYSTKICH playlist, nie pokazujemy licznika 0 bez słowa', async () => {
    wlacz();
    // Odmowa bez ograniczenia do jednej playlisty — dotyczy każdej.
    atrapa.scenariusz('odmowa-uprawnien', { sciezka: '/items' });

    const wynik = await wczytajWszystko({ odczekaj });

    expect(wynik.licznik).toBe(0);
    expect(wynik.blad).not.toBeNull();
    expect(wynik.blad.ponowienie).toBe(true);
    expect(widokE1({ playlisty: wynik.playlisty, licznik: 0, blad: wynik.blad })).toContain('Spróbuj ponownie');
  });

  it('gdy odmowa dotyczy jednej playlisty, reszta wczytuje się normalnie', async () => {
    const dane = wlacz();
    atrapa.scenariusz('odmowa-uprawnien', { playlista: 'pl-poranek' });

    const wynik = await wczytajWszystko({ odczekaj });
    const poranek = wynik.playlisty.find((p) => p.id === 'pl-poranek');

    expect(poranek.pominieta).toBe(true);
    expect(wynik.blad).toBeNull();
    expect(wynik.licznik).toBeGreaterThan(0);
    expect(wynik.licznik).toBeLessThanOrEqual(oczekiwanyLicznik(dane));
  });

  it('playlista bez utworów: kafelek „0 utworów” i licznik bez zmian', async () => {
    const dane = daneStartowe();
    dane.playlisty.push({
      id: 'pl-pusta',
      name: 'Pusta',
      owner: { id: 'uzytkownik-a', display_name: 'Użytkownik A' },
      collaborative: false,
      public: false,
      snapshot_id: 'v-pl-pusta-0001',
      items: { total: 0 },
      _pozycje: [],
      _utworyDoOdczytu: true,
    });
    dane.biblioteka['uzytkownik-a'].push('pl-pusta');
    wlacz(dane);

    const wynik = await wczytajWszystko({ odczekaj });
    const pusta = wynik.playlisty.find((p) => p.id === 'pl-pusta');

    expect(pusta.pozycje).toEqual([]);
    expect(pusta.liczbaUtworow).toBe(0);
    expect(wynik.licznik).toBe(oczekiwanyLicznik(dane));
    expect(liczbaUtworow(0)).toBe('0 utworów');
    expect(widokE1({ playlisty: wynik.playlisty })).toContain('0 utworów');
  });

  it('plik lokalny nie liczy się do licznika, choć jest niedostępny (A8)', async () => {
    wlacz();
    const { playlisty } = await wczytajWszystko({ odczekaj });

    const skupienie = playlisty.find((p) => p.id === 'pl-skupienie');
    const lokalne = skupienie.pozycje.filter((p) => p.rodzaj === RODZAJ_POZYCJI.PLIK_LOKALNY);

    expect(lokalne).toHaveLength(1);
    expect(lokalne[0].utwor.dostepny).toBe(false);
    expect(niedostepnePozycje(skupienie).map((p) => p.numer)).not.toContain(lokalne[0].numer);
  });

  it('odcinek podcastu nie liczy się do licznika (A8)', () => {
    const odcinek = {
      is_local: false,
      track: { type: 'episode', id: 'ep-1', uri: 'spotify:episode:ep-1', name: 'Odcinek', is_playable: false, artists: [], album: {} },
    };
    expect(rodzajPozycji(odcinek)).toBe(RODZAJ_POZYCJI.ODCINEK_PODCASTU);
    expect(czyNiedostepny(odcinek.track)).toBe(true);

    const playlista = {
      mozliwaEdycja: true,
      pozycje: [{ numer: 1, rodzaj: rodzajPozycji(odcinek), utwor: { dostepny: false } }],
    };
    expect(licznikNiedostepnych([playlista])).toBe(0);
  });

  it('utwór bez pola is_playable jest traktowany jako dostępny (D3, D4)', () => {
    // Pole przychodzi tylko z parametrem „market”. Gdyby go zabrakło, nie
    // wyszarzamy całej biblioteki — zakładamy dostępność.
    expect(czyNiedostepny({ id: 'x', name: 'Bez pola' })).toBe(false);
  });

  it('„Odśwież” w trakcie wczytywania nie uruchamia drugiego wczytywania', async () => {
    wlacz();

    const pierwsze = wczytajWszystko({ odczekaj });
    expect(czyTrwaWczytywanie()).toBe(true);
    const drugie = wczytajWszystko({ odczekaj });
    expect(drugie).toBe(pierwsze);

    const wynik = await pierwsze;
    const poPierwszym = atrapa.zapytania.length;
    expect(czyTrwaWczytywanie()).toBe(false);

    // Dopiero po zakończeniu „Odśwież” wczytuje wszystko ponownie (A6).
    const powtorka = await wczytajWszystko({ odczekaj });
    expect(atrapa.zapytania.length).toBe(poPierwszym * 2);
    expect(powtorka.licznik).toBe(wynik.licznik);
  });

  it('„Odśwież” jest nieaktywny w trakcie wczytywania', () => {
    const wTrakcie = widokE1({ playlisty: [], wczytywanie: { sprawdzone: 1, wszystkie: 6 } });
    const poWczytaniu = widokE1({ playlisty: [] });

    expect(wTrakcie).toMatch(/data-akcja="odswiez"\s+aria-disabled="true"/);
    expect(poWczytaniu).not.toContain('aria-disabled="true"');
  });

  it('własna playlista bez liczby utworów od Spotify pokazuje liczbę wczytanych pozycji', async () => {
    // Na prawdziwym koncie Spotify nie podaje liczby utworów nawet dla
    // własnych playlist (sprawdzone 25.11.2026), a dopisek z A2 należy się
    // tylko cudzym playlistom.
    const dane = daneStartowe();
    // Spotify nie podaje liczby utworów ani w `items`, ani w `tracks`.
    for (const playlista of dane.playlisty) { playlista.items = null; playlista.tracks = null; }
    wlacz(dane);

    const { playlisty } = await wczytajWszystko({ odczekaj });
    const poranek = playlisty.find((p) => p.id === 'pl-poranek');

    expect(poranek.liczbaUtworow).toBeNull();
    expect(iloscUtworow(poranek)).toBe(poranek.pozycje.length);

    const html = widokE1({ playlisty });
    expect(html).not.toContain('Playlista innej osoby');
    expect(html).toContain(`${poranek.pozycje.length} utworów`);
  });

  it('playlisty, której nie udało się odczytać, nie opisujemy liczbą „0 utworów”', () => {
    const pominieta = {
      id: 'pl-x', nazwa: 'Współtworzona', liczbaUtworow: null, mozliwaEdycja: true,
      wczytana: true, pominieta: true, pozycje: [],
    };
    expect(iloscUtworow(pominieta)).toBeNull();
    expect(liczbaUtworow(null)).toBe('');
    expect(widokE1({ playlisty: [pominieta] })).not.toContain('0 utworów');
  });

  it('długa nazwa playlisty ma pełną nazwę w podpowiedzi', () => {
    const nazwa = 'Bardzo długa nazwa playlisty, która nie zmieści się w kafelku';
    const html = widokE1({ playlisty: [{ id: 'pl-x', nazwa, liczbaUtworow: 3 }] });
    expect(html).toContain(`title="${nazwa}"`);
  });

  it('nazwa playlisty z nawiasami ostrymi nie trafia do HTML jako znaczniki', () => {
    const html = widokE1({ playlisty: [{ id: 'pl-x', nazwa: '<script>', liczbaUtworow: 1 }] });
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('lista playlist też jest stronicowana (A6)', async () => {
    const dane = daneStartowe();
    const idy = [];
    for (let numer = 1; numer <= 60; numer += 1) {
      const id = `pl-wiele-${numer}`;
      idy.push(id);
      dane.playlisty.push({
        id,
        name: `Playlista ${numer}`,
        owner: { id: 'uzytkownik-a', display_name: 'Użytkownik A' },
        collaborative: false,
        public: false,
        snapshot_id: `v-${id}-0001`,
        items: { total: 0 },
        _pozycje: [],
        _utworyDoOdczytu: true,
      });
    }
    dane.biblioteka['uzytkownik-a'] = idy;
    wlacz(dane);

    const playlisty = await wczytajPlaylisty({ konto: { id: 'uzytkownik-a', kraj: 'PL' }, odczekaj });
    expect(playlisty).toHaveLength(60);

    const strony = atrapa.zapytania.filter((z) => z.sciezka === '/v1/me/playlists');
    expect(strony).toHaveLength(2);
  });
});

// ---------------------------------------------------------------------------

describe('F02 · kształt odpowiedzi Spotify (sprawdzone na prawdziwym koncie 25.11.2026)', () => {
  // Te testy pilnują nazw pól, na których poległa pierwsza wersja karty:
  // kod czytał `track` i `tracks.total`, a Spotify oddaje `item` i
  // `items.total` (docs/plan.md 2.17). Atrapa odpowiada już jak Spotify,
  // a kod przyjmuje oba warianty, więc nie zależymy od jednej nazwy.

  it('utwór pozycji czytamy z pola „item”, a gdy go nie ma — z „track”', () => {
    const utwor = { id: 'tr-1', uri: 'spotify:track:tr-1', name: 'Coś', is_playable: false };

    expect(utworPozycji({ is_local: false, item: utwor })).toBe(utwor);
    expect(utworPozycji({ is_local: false, track: utwor })).toBe(utwor);
    expect(utworPozycji({ is_local: false })).toBeNull();
    expect(utworPozycji(null)).toBeNull();
  });

  it('pozycja w kształcie prawdziwego Spotify daje niedostępny utwór', () => {
    const pozycja = {
      is_local: false,
      item: {
        type: 'track', id: 'tr-1', uri: 'spotify:track:tr-1', name: 'Coś',
        is_playable: false, restrictions: { reason: 'market' },
        artists: [{ name: 'Ktoś' }], album: { name: 'Album', release_date: '2011-05-01' },
      },
    };
    const wynik = naPozycje(pozycja, 1);

    expect(wynik.rodzaj).toBe(RODZAJ_POZYCJI.UTWOR);
    expect(wynik.utwor.dostepny).toBe(false);
    expect(wynik.utwor.powodNiedostepnosci).toBe('market');
    expect(wynik.utwor.rok).toBe(2011);
    expect(czyLiczySieDoLicznika(pozycja)).toBe(true);
  });

  it('parametr fields prosi o utwór pod oboma nazwami', () => {
    expect(POLA_POZYCJI).toContain('item(');
    expect(POLA_POZYCJI).toContain('track(');
    expect(POLA_POZYCJI).toContain('is_playable');
  });

  it('atrapa oddaje pozycje tak jak Spotify: w polu „item”', async () => {
    wlacz();
    const { playlisty } = await wczytajWszystko({ odczekaj });
    const poranek = playlisty.find((p) => p.id === 'pl-poranek');

    expect(poranek.liczbaUtworow).toBe(poranek.pozycje.length);
    expect(niedostepnePozycje(poranek).length).toBeGreaterThan(0);
  });

  it('odcinek podcastu rozpoznajemy też po polu „episode”', () => {
    const odcinek = { is_local: false, item: { episode: true, uri: 'spotify:episode:e1', is_playable: false } };
    expect(rodzajPozycji(odcinek)).toBe(RODZAJ_POZYCJI.ODCINEK_PODCASTU);
    expect(czyLiczySieDoLicznika(odcinek)).toBe(false);
  });
});

describe('F02-KA6 · okładka playlisty na kafelku (DEC-22)', () => {
  // Atrapa oddaje playlisty tak, jak przychodzą ze Spotify, więc okładkę
  // dopisujemy w teście — dane startowe zostają bez grafik (DEC-22). Adresy są
  // fikcyjne i nikt ich nie pobiera: `widokE1` zwraca tekst, nie rysuje DOM.
  const OKLADKI = [
    { url: 'https://atrapa.test/poranek-640.jpg', width: 640, height: 640 },
    { url: 'https://atrapa.test/poranek-300.jpg', width: 300, height: 300 },
    { url: 'https://atrapa.test/poranek-60.jpg', width: 60, height: 60 },
  ];

  it('playlista z okładką: kafelek pokazuje grafikę ze Spotify', async () => {
    const dane = daneStartowe();
    dane.playlisty.find((p) => p.id === 'pl-poranek').images = OKLADKI;
    wlacz(dane);

    const { playlisty, licznik } = await wczytajWszystko({ odczekaj });
    const html = widokE1({ playlisty, licznik });

    // Rozmiar docelowy to 300 px, nie największy dostępny: kwadrat kafelka ma
    // 180–240 px, a konto może mieć kilkadziesiąt playlist naraz.
    expect(playlisty.find((p) => p.id === 'pl-poranek').okladka).toBe(OKLADKI[1].url);
    expect(html).toContain('karta__okladka-obraz');
    expect(html).toContain(`src="${OKLADKI[1].url}"`);
    // Nazwa playlisty stoi w kafelku pod grafiką, więc obraz nie dubluje jej
    // dla czytnika ekranu; `lazy` oszczędza łącze przy dużej siatce.
    expect(html).toContain('alt=""');
    expect(html).toContain('loading="lazy"');
  });

  it('playlista bez okładki: kafelek pokazuje zastępczy znak, siatka zostaje równa', async () => {
    const dane = wlacz();

    const { playlisty, licznik } = await wczytajWszystko({ odczekaj });
    const html = widokE1({ playlisty, licznik });

    expect(playlisty.every((p) => p.okladka === null)).toBe(true);
    expect(html).not.toContain('karta__okladka-obraz');
    expect(html).toContain('♪');
    // Każda playlista ma swój kafelek, mimo braku grafik.
    expect((html.match(/karta__okladka/g) ?? [])).toHaveLength(playlisty.length);
    expect(playlisty).toHaveLength(dane.biblioteka['uzytkownik-a'].length - 1);
  });

  it('okładka bez podanych wymiarów: bierzemy pierwszą z listy', async () => {
    // Dla playlisty bez własnej grafiki Spotify składa mozaikę z okładek
    // utworów i czasem nie podaje jej wymiarów.
    const dane = daneStartowe();
    dane.playlisty.find((p) => p.id === 'pl-trening').images = [
      { url: 'https://atrapa.test/mozaika.jpg', width: null, height: null },
    ];
    wlacz(dane);

    const { playlisty } = await wczytajWszystko({ odczekaj });

    expect(playlisty.find((p) => p.id === 'pl-trening').okladka).toBe('https://atrapa.test/mozaika.jpg');
  });

  it('pusta albo uszkodzona lista `images`: brak okładki, bez wyjątku', async () => {
    const dane = daneStartowe();
    dane.playlisty.find((p) => p.id === 'pl-wieczor').images = [];
    // Wpis bez adresu — gdyby Spotify kiedyś oddało niepełną pozycję.
    dane.playlisty.find((p) => p.id === 'pl-podroze').images = [{ width: 640, height: 640 }];
    wlacz(dane);

    const { playlisty, licznik } = await wczytajWszystko({ odczekaj });

    expect(playlisty.find((p) => p.id === 'pl-wieczor').okladka).toBe(null);
    expect(playlisty.find((p) => p.id === 'pl-podroze').okladka).toBe(null);
    // Licznik nie zależy od okładek (F02-KA1).
    expect(licznik).toBe(oczekiwanyLicznik(dane));
  });
});

describe('F02-KA7 · liczba niedostępnych na kafelku (DEC-23)', () => {
  it('playlista z niedostępnymi: wiersz pod liczbą utworów', async () => {
    wlacz();
    const { playlisty, licznik } = await wczytajWszystko({ odczekaj });
    const html = widokE1({ playlisty, licznik });

    const zNiedostepnymi = playlisty.filter((p) => niedostepnePozycje(p).length > 0);
    expect(zNiedostepnymi.length).toBeGreaterThan(0);
    for (const playlista of zNiedostepnymi) {
      expect(html).toContain(liczbaNiedostepnych(niedostepnePozycje(playlista).length));
    }
    expect((html.match(/karta__opis--niedostepne/g) ?? [])).toHaveLength(zNiedostepnymi.length);
  });

  it('kafelki sumują się do licznika na pasku akcji', async () => {
    wlacz();
    const { playlisty, licznik } = await wczytajWszystko({ odczekaj });

    // Widok i pasek akcji liczą tą samą funkcją, więc suma po kafelkach musi
    // dać dokładnie licznik — inaczej użytkownik widzi dwie różne prawdy.
    const suma = playlisty.reduce((ile, p) => ile + niedostepnePozycje(p).length, 0);
    expect(suma).toBe(licznik);
    expect(suma).toBe(licznikNiedostepnych(playlisty));
  });

  it('playlista bez niedostępnych nie dostaje wiersza', async () => {
    const dane = daneStartowe();
    for (const playlista of dane.playlisty) {
      for (const pozycja of playlista._pozycje) {
        if (pozycja.track) pozycja.track.is_playable = true;
      }
    }
    wlacz(dane);

    const { playlisty, licznik } = await wczytajWszystko({ odczekaj });
    const html = widokE1({ playlisty, licznik });

    expect(licznik).toBe(0);
    expect(html).not.toContain('karta__opis--niedostepne');
    // Liczba utworów zostaje — zniknął tylko drugi wiersz.
    expect(html).toContain('karta__opis');
  });

  it('odmiana: 1 niedostępny utwór, 2–4 niedostępne utwory, 5 i więcej niedostępnych utworów', () => {
    expect(liczbaNiedostepnych(1)).toBe('1 niedostępny utwór');
    expect(liczbaNiedostepnych(3)).toBe('3 niedostępne utwory');
    expect(liczbaNiedostepnych(5)).toBe('5 niedostępnych utworów');
    // Nastki idą z dopełniaczem, mimo końcówki 2–4.
    expect(liczbaNiedostepnych(12)).toBe('12 niedostępnych utworów');
    expect(liczbaNiedostepnych(22)).toBe('22 niedostępne utwory');
  });
});

describe('F02-KA8 · przełącznik „Tylko playlisty z niedostępnymi utworami”', () => {
  /** Ile kafelków z treścią (bez szkieletów) jest w HTML. */
  function kafelkiPlaylist(html) {
    return html.match(/data-playlista="[^"]*"/g) ?? [];
  }

  it('przełącznik stoi pod paskiem akcji, a nie obok „Odśwież”', async () => {
    wlacz();
    const { playlisty, licznik } = await wczytajWszystko({ odczekaj });
    const html = widokE1({ playlisty, licznik, tylkoZNiedostepnymi: true });

    const pasek = html.match(/<div class="pasek-akcji">[\s\S]*?<\/div>/)?.[0] ?? '';
    expect(pasek).toContain('data-akcja="niedostepne"');
    expect(pasek).not.toContain('data-akcja="tylko-niedostepne"');
    expect(html.indexOf('class="filtr-playlist"')).toBeGreaterThan(html.indexOf('data-akcja="odswiez"'));
    expect(html.indexOf('class="filtr-playlist"')).toBeLessThan(html.indexOf('class="siatka-playlist"'));
  });

  it('przełącznik to pole z role="switch"', async () => {
    wlacz();
    const { playlisty, licznik } = await wczytajWszystko({ odczekaj });
    const html = widokE1({ playlisty, licznik, tylkoZNiedostepnymi: true });

    expect(html).toContain('Tylko playlisty z niedostępnymi utworami');
    expect(html).toMatch(/<input type="checkbox" role="switch"[^>]*data-akcja="tylko-niedostepne"[^>]*checked/);
  });

  it('włączony: zostają tylko playlisty z niedostępnymi, a kafelki nadal sumują się do licznika', async () => {
    // W danych startowych każda playlista do edycji ma coś niedostępnego,
    // więc jedną „naprawiamy”, żeby filtr miał co schować.
    const dane = daneStartowe();
    const naprawiona = dane.playlisty.find((p) => p._pozycje.some((x) => x.track?.is_playable === false));
    for (const pozycja of naprawiona._pozycje) if (pozycja.track) pozycja.track.is_playable = true;
    wlacz(dane);
    const { playlisty, licznik } = await wczytajWszystko({ odczekaj });
    const html = widokE1({ playlisty, licznik, tylkoZNiedostepnymi: true });

    const zNiedostepnymi = playlisty.filter((p) => niedostepnePozycje(p).length > 0);
    const bez = playlisty.filter((p) => niedostepnePozycje(p).length === 0);
    expect(bez.length).toBeGreaterThan(0);
    expect(kafelkiPlaylist(html)).toHaveLength(zNiedostepnymi.length);
    for (const playlista of bez) expect(html).not.toContain(`data-playlista="${playlista.id}"`);

    const suma = zNiedostepnymi.reduce((ile, p) => ile + niedostepnePozycje(p).length, 0);
    expect(suma).toBe(licznik);
  });

  it('wyłączony: siatka pokazuje wszystkie playlisty, a przełącznik nie jest zaznaczony', async () => {
    wlacz();
    const { playlisty, licznik } = await wczytajWszystko({ odczekaj });
    const html = widokE1({ playlisty, licznik, tylkoZNiedostepnymi: false });

    expect(kafelkiPlaylist(html)).toHaveLength(playlisty.length);
    expect(html).not.toMatch(/data-akcja="tylko-niedostepne"[^>]*checked/);
  });

  it('włączony, ale nic nie jest niedostępne: osobny komunikat, nie „Nie masz jeszcze playlist.”', async () => {
    const dane = daneStartowe();
    for (const playlista of dane.playlisty) {
      for (const pozycja of playlista._pozycje) {
        if (pozycja.track) pozycja.track.is_playable = true;
      }
    }
    wlacz(dane);
    const { playlisty, licznik } = await wczytajWszystko({ odczekaj });
    const html = widokE1({ playlisty, licznik, tylkoZNiedostepnymi: true });

    expect(html).toContain('Żadna playlista nie ma niedostępnych utworów.');
    expect(html).not.toContain('Nie masz jeszcze playlist.');
    // Przełącznik zostaje, żeby dało się wrócić do wszystkich playlist.
    expect(html).toContain('data-akcja="tylko-niedostepne"');
  });

  it('konto bez playlist: bez przełącznika, zostaje stan pusty z F02-KA3', () => {
    const html = widokE1({ playlisty: [], tylkoZNiedostepnymi: true });
    expect(html).toContain('Nie masz jeszcze playlist.');
    expect(html).not.toContain('data-akcja="tylko-niedostepne"');
  });

  it('playlisty jeszcze niesprawdzone albo nieodczytane nie znikają — nie wiemy, ile mają niedostępnych', () => {
    const czeka = { id: 'pl-a', nazwa: 'A', mozliwaEdycja: true, wczytana: false, pozycje: [] };
    const pominieta = {
      id: 'pl-b', nazwa: 'B', mozliwaEdycja: true, wczytana: true, pominieta: true, pozycje: [],
    };
    const czysta = { id: 'pl-c', nazwa: 'C', mozliwaEdycja: true, wczytana: true, pozycje: [] };
    expect(czyPokazacPrzyFiltrze(czeka)).toBe(true);
    expect(czyPokazacPrzyFiltrze(pominieta)).toBe(true);
    expect(czyPokazacPrzyFiltrze(czysta)).toBe(false);

    const html = widokE1({ playlisty: [pominieta, czysta], tylkoZNiedostepnymi: true });
    expect(html).toContain('data-playlista="pl-b"');
    expect(html).not.toContain('data-playlista="pl-c"');
  });

  it('na żywym ekranie przełącznik startuje zaznaczony', () => {
    expect(FILTR_E1_DOMYSLNIE).toBe(true);
  });

  it('bez podanej opcji widok pokazuje wszystko — domyślne zaznaczenie trzyma stan E1 w main.js', async () => {
    wlacz();
    const { playlisty, licznik } = await wczytajWszystko({ odczekaj });
    expect(kafelkiPlaylist(widokE1({ playlisty, licznik }))).toHaveLength(playlisty.length);
  });
});
