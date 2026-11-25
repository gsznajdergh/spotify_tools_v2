/**
 * F00-KA4 i F00-KA5 — atrapa Spotify i dane startowe (DEC-19).
 *
 * Wszystkie oczekiwane liczby są liczone z pliku `src/atrapa/dane-startowe.js`,
 * a nie wpisane w test (docs/plan.md, sekcja 6 i P9). Jedyne liczby wpisane
 * wprost to te, które wymienia karta F00 w sekcji „Dane” — bo właśnie je
 * ten test ma pilnować.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { daneStartowe, NIEDOSTEPNE_DEF, UKLAD_PLAYLIST } from '../src/atrapa/dane-startowe.js';
import { wlaczAtrape, SCENARIUSZE } from '../src/atrapa/fetch.js';
import { utworzAtrapeOdtwarzacza } from '../src/atrapa/odtwarzacz.js';
import {
  zapytaj, ustawToken, zapomnijToken,
  BladPolaczenia, BladSesji, BladDostepu, BladPrzydzialu, BladZmienionejPlaylisty,
} from '../src/spotify/zapytania.js';

/** Liczy pozycje z niedostępnym utworem, pomijając pliki lokalne (A8). */
function policzNiedostepne(pozycje) {
  return pozycje.filter((p) => !p.is_local && p.track?.is_playable === false).length;
}

// ---------------------------------------------------------------------------

describe('F00-KA5 · dane startowe zgodne z sekcją „Dane” karty F00', () => {
  const dane = daneStartowe();
  const playlista = (id) => dane.playlisty.find((p) => p.id === id);

  it('są dwa konta: A z Premium i B bez Premium, oba z krajem PL', () => {
    expect(dane.konta['uzytkownik-a'].country).toBe('PL');
    expect(dane.konta['uzytkownik-a'].product).toBe('premium');
    expect(dane.konta['uzytkownik-b'].country).toBe('PL');
    expect(dane.konta['uzytkownik-b'].product).not.toBe('premium');
  });

  it('Użytkownik A widzi 6 playlist: 5 własnych i 1 cudzą obserwowaną', () => {
    const idy = dane.biblioteka['uzytkownik-a'];
    expect(idy).toHaveLength(6);
    const wlasne = idy.filter((id) => playlista(id).owner.id === 'uzytkownik-a');
    expect(wlasne).toHaveLength(5);
    expect(idy).toContain(dane.obserwowanaId);
  });

  it('5 własnych playlist A nazywa się Poranek, Trening, Wieczór, Podróże, Skupienie i ma po 25 pozycji', () => {
    const wlasne = dane.biblioteka['uzytkownik-a']
      .map(playlista)
      .filter((p) => p.owner.id === 'uzytkownik-a');
    expect(wlasne.map((p) => p.name)).toEqual(['Poranek', 'Trening', 'Wieczór', 'Podróże', 'Skupienie']);
    for (const p of wlasne) expect(p._pozycje).toHaveLength(25);
  });

  it.each([
    ['pl-poranek', [4, 12, 20]],
    ['pl-trening', [7, 18]],
    ['pl-wieczor', [3, 10, 23]],
    ['pl-podroze', [15, 25]],
    ['pl-skupienie', [6, 21]],
  ])('%s ma niedostępne utwory dokładnie na pozycjach %j', (id, oczekiwane) => {
    const pozycje = playlista(id)._pozycje
      .map((p, nr) => (!p.is_local && p.track.is_playable === false ? nr + 1 : null))
      .filter(Boolean);
    expect(pozycje).toEqual(oczekiwane);
  });

  it('razem 12 niedostępnych pozycji na playlistach A, które można edytować', () => {
    const licznik = dane.biblioteka['uzytkownik-a']
      .map(playlista)
      .filter((p) => p.owner.id === 'uzytkownik-a')
      .reduce((suma, p) => suma + policzNiedostepne(p._pozycje), 0);
    expect(licznik).toBe(12);
  });

  it('na Podróżach pozycje 15 i 25 to ten sam utwór (A7, DEC-20)', () => {
    const pozycje = playlista('pl-podroze')._pozycje;
    expect(pozycje[14].track.uri).toBe(pozycje[24].track.uri);
    expect(pozycje[14].track.is_playable).toBe(false);
  });

  it('na Skupieniu pozycja 13 to plik lokalny, nie utwór (A8)', () => {
    const pozycja = playlista('pl-skupienie')._pozycje[12];
    expect(pozycja.is_local).toBe(true);
    expect(pozycja.track.id).toBeNull();
  });

  it('plik lokalny nie wchodzi do licznika niedostępnych', () => {
    const p = playlista('pl-skupienie');
    const wszystkieNiegrające = p._pozycje.filter((x) => x.track?.is_playable === false).length;
    expect(wszystkieNiegrające).toBe(3); // 2 niedostępne utwory + plik lokalny
    expect(policzNiedostepne(p._pozycje)).toBe(2);
  });

  it('szósta playlista A jest cudza, bez liczby utworów i bez odczytu utworów (A2, N5)', () => {
    const p = playlista(dane.obserwowanaId);
    expect(p.owner.id).toBe('uzytkownik-c');
    expect(p.tracks).toBeNull();
    expect(p._utworyDoOdczytu).toBe(false);
  });

  it('Polubione A to 30 utworów, niedostępne na pozycjach 7 i 19', () => {
    const polubione = dane.polubione['uzytkownik-a'];
    expect(polubione).toHaveLength(30);
    const niedostepne = polubione
      .map((p, nr) => (p.track.is_playable === false ? nr + 1 : null))
      .filter(Boolean);
    expect(niedostepne).toEqual([7, 19]);
  });

  it('Polubione A są uporządkowane od najnowszego polubienia (A17)', () => {
    const daty = dane.polubione['uzytkownik-a'].map((p) => Date.parse(p.added_at));
    const posortowaneMalejaco = [...daty].sort((a, b) => b - a);
    expect(daty).toEqual(posortowaneMalejaco);
  });

  it('jedna z wersji zamiennika dla Polubionych pozycja 7 jest już polubiona (A19)', () => {
    const polubione = dane.polubione['uzytkownik-a'];
    const niedostepny = polubione[6].track;
    const klucz = Object.keys(NIEDOSTEPNE_DEF)
      .find((k) => NIEDOSTEPNE_DEF[k].utwor.id === niedostepny.id);
    const wersje = dane.wersje[klucz];
    const jużPolubione = wersje.filter((w) => polubione.some((p) => p.track.uri === w.uri));
    expect(jużPolubione).toHaveLength(1);
    expect(jużPolubione[0].is_playable).toBe(true);
  });

  it('Użytkownik B ma 2 własne playlisty po 10 utworów, na pierwszej 1 niedostępny', () => {
    const idy = dane.biblioteka['uzytkownik-b'];
    expect(idy).toHaveLength(2);
    const plB = idy.map(playlista);
    for (const p of plB) expect(p._pozycje).toHaveLength(10);
    expect(policzNiedostepne(plB[0]._pozycje)).toBe(1);
    expect(policzNiedostepne(plB[1]._pozycje)).toBe(0);
  });

  it('licznik po dołączeniu Polubionych (stan po F09) wynosi 14', () => {
    const zPlaylist = dane.biblioteka['uzytkownik-a']
      .map(playlista)
      .filter((p) => p.owner.id === 'uzytkownik-a')
      .reduce((suma, p) => suma + policzNiedostepne(p._pozycje), 0);
    const zPolubionych = policzNiedostepne(dane.polubione['uzytkownik-a']);
    expect(zPlaylist + zPolubionych).toBe(14);
  });

  it('każdy niedostępny utwór ma od 2 do 5 dostępnych wersji i co najmniej jedną niedostępną', () => {
    for (const [klucz, wersje] of Object.entries(dane.wersje)) {
      const dostepne = wersje.filter((w) => w.is_playable === true);
      const niedostepne = wersje.filter((w) => w.is_playable === false);
      expect(dostepne.length, `${klucz}: dostępne wersje`).toBeGreaterThanOrEqual(2);
      expect(dostepne.length, `${klucz}: dostępne wersje`).toBeLessThanOrEqual(5);
      expect(niedostepne.length, `${klucz}: wersje do odfiltrowania przez F05`).toBeGreaterThanOrEqual(1);
    }
  });

  it.each([
    ['bieg-na-osma', 'Trening 7'],
    ['droga-numer-siedem', 'Podróże 15 i 25'],
  ])('dla %s (%s) nie ma żadnej wersji tego samego wykonawcy', (klucz) => {
    const wykonawca = NIEDOSTEPNE_DEF[klucz].utwor.wykonawcy[0];
    const tegoSamego = dane.wersje[klucz].filter((w) => w.artists[0].name === wykonawca);
    expect(tegoSamego).toEqual([]);
  });

  it('wszystkie dane są fikcyjne: konta nazywają się „Użytkownik A/B/C”', () => {
    const nazwy = new Set(dane.playlisty.map((p) => p.owner.display_name));
    expect([...nazwy].sort()).toEqual(['Użytkownik A', 'Użytkownik B', 'Użytkownik C']);
  });

  it('układ playlist w pliku zgadza się z liczbą pozycji w zbudowanych danych', () => {
    for (const uklad of UKLAD_PLAYLIST) {
      expect(playlista(uklad.id)._pozycje).toHaveLength(uklad.ile);
    }
  });
});

// ---------------------------------------------------------------------------

describe('Atrapa Spotify · odczyt przez warstwę zapytań', () => {
  let atrapa;

  beforeEach(() => {
    atrapa = wlaczAtrape({ uzytkownik: 'uzytkownik-a' });
    ustawToken('atrapa-token-dostepu');
  });

  afterEach(() => {
    atrapa.wylacz();
    zapomnijToken();
  });

  it('GET /me zwraca konto z krajem i rodzajem konta', async () => {
    const konto = await zapytaj('/me');
    expect(konto.id).toBe('uzytkownik-a');
    expect(konto.country).toBe('PL');
    expect(konto.product).toBe('premium');
  });

  it('GET /me/playlists zwraca 6 playlist Użytkownika A', async () => {
    const strona = await zapytaj('/me/playlists', { parametry: { limit: 50 } });
    expect(strona.items).toHaveLength(6);
    expect(strona.total).toBe(6);
  });

  it('pole is_playable pojawia się tylko wtedy, gdy zapytanie podało market (D3)', async () => {
    const bez = await zapytaj('/playlists/pl-poranek/items', { parametry: { limit: 50 } });
    expect(bez.items[3].track).not.toHaveProperty('is_playable');

    const z = await zapytaj('/playlists/pl-poranek/items', { parametry: { limit: 50, market: 'PL' } });
    expect(z.items[3].track.is_playable).toBe(false);
    expect(z.items[3].track.restrictions.reason).toBe('market');
  });

  it('utworów cudzej playlisty obserwowanej nie da się odczytać (A2)', async () => {
    await expect(zapytaj('/playlists/pl-uzytkownika-c/items', { parametry: { market: 'PL' } }))
      .rejects.toThrow(BladDostepu);
  });

  it('odczyt playlisty stronicuje po 50 pozycji', async () => {
    const strona = await zapytaj('/playlists/pl-poranek/items', { parametry: { limit: 50, market: 'PL' } });
    expect(strona.items).toHaveLength(25);
    expect(strona.next).toBeNull();
  });

  it('wyszukiwanie z artist: zwraca tylko wersje tego samego wykonawcy', async () => {
    const wynik = await zapytaj('/search', {
      parametry: { q: 'track:"Ostatni deszcz" artist:"Ola Wrona"', type: 'track', market: 'PL', limit: 10 },
    });
    expect(wynik.tracks.items.length).toBeGreaterThan(0);
    for (const u of wynik.tracks.items) expect(u.artists[0].name).toBe('Ola Wrona');
  });

  it('wyszukiwanie zwraca też wersje niedostępne — F05 ma je odfiltrować (F05-KA3)', async () => {
    const wynik = await zapytaj('/search', {
      parametry: { q: 'track:"Ostatni deszcz" artist:"Ola Wrona"', type: 'track', market: 'PL', limit: 10 },
    });
    expect(wynik.tracks.items.some((u) => u.is_playable === false)).toBe(true);
  });

  it('dla „Bieg na ósmą” zapytanie z artist: nie daje nic, a bez artist: daje wersje innych wykonawców (D6)', async () => {
    const zWykonawca = await zapytaj('/search', {
      parametry: { q: 'track:"Bieg na ósmą" artist:"Chłodny Front"', type: 'track', market: 'PL', limit: 10 },
    });
    expect(zWykonawca.tracks.items).toHaveLength(0);

    const bezWykonawcy = await zapytaj('/search', {
      parametry: { q: 'track:"Bieg na ósmą"', type: 'track', market: 'PL', limit: 10 },
    });
    expect(bezWykonawcy.tracks.items.length).toBeGreaterThan(0);
  });

  it('wyszukiwanie odrzuca limit powyżej 10 — tyle daje tryb deweloperski (2.3)', async () => {
    await expect(zapytaj('/search', { parametry: { q: 'track:"Ostatni deszcz"', type: 'track', limit: 50 } }))
      .rejects.toThrow();
  });

  it('GET /me/tracks zwraca 30 Polubionych z polem is_playable przy market', async () => {
    const strona = await zapytaj('/me/tracks', { parametry: { limit: 50, market: 'PL' } });
    expect(strona.total).toBe(30);
    expect(strona.items[6].track.is_playable).toBe(false);
  });

  it('GET /me/library/contains mówi, które adresy są już polubione (A19)', async () => {
    const polubione = atrapa.dane.polubione['uzytkownik-a'];
    const jestem = polubione[0].track.uri;
    const nieJestem = atrapa.dane.wersje['rozklad-jazdy'][0].uri;
    const wynik = await zapytaj('/me/library/contains', { parametry: { uris: `${jestem},${nieJestem}` } });
    expect(wynik).toEqual([true, false]);
  });
});

// ---------------------------------------------------------------------------

describe('Atrapa Spotify · zapis i wykrywanie zmiany playlisty', () => {
  let atrapa;

  beforeEach(() => {
    atrapa = wlaczAtrape({ uzytkownik: 'uzytkownik-a' });
    ustawToken('atrapa-token-dostepu');
  });

  afterEach(() => {
    atrapa.wylacz();
    zapomnijToken();
  });

  it('dodanie utworu na pozycję zmienia wersję playlisty (snapshot_id)', async () => {
    const przed = (await zapytaj('/playlists/pl-poranek', { parametry: { fields: 'snapshot_id' } })).snapshot_id;
    const wynik = await zapytaj('/playlists/pl-poranek/items', {
      metoda: 'POST',
      cialo: { uris: [atrapa.dane.wersje['ostatni-deszcz'][0].uri], position: 3 },
    });
    expect(wynik.snapshot_id).not.toBe(przed);
  });

  it('usunięcie po adresie usuwa wszystkie wystąpienia utworu na playliście (2.4)', async () => {
    const adres = atrapa.dane.playlisty.find((p) => p.id === 'pl-podroze')._pozycje[14].track.uri;
    await zapytaj('/playlists/pl-podroze/items', { metoda: 'DELETE', cialo: { items: [{ uri: adres }] } });
    const pozostale = atrapa.dane.playlisty.find((p) => p.id === 'pl-podroze')._pozycje
      .filter((p) => p.track?.uri === adres);
    expect(pozostale).toHaveLength(0);
  });

  it('usunięcie ze starą wersją playlisty jest odrzucane (A5, D9)', async () => {
    const adres = atrapa.dane.playlisty.find((p) => p.id === 'pl-poranek')._pozycje[3].track.uri;
    await expect(zapytaj('/playlists/pl-poranek/items', {
      metoda: 'DELETE',
      cialo: { items: [{ uri: adres }], snapshot_id: 'v-pl-poranek-stara' },
    })).rejects.toThrow(BladZmienionejPlaylisty);
  });

  it('nie da się zapisać na cudzej playliście (N5, D10)', async () => {
    await expect(zapytaj('/playlists/pl-uzytkownika-c/items', {
      metoda: 'POST',
      cialo: { uris: ['spotify:track:tr-nd-01-w1'], position: 0 },
    })).rejects.toThrow(BladDostepu);
  });

  it('scenariusz „playlista-zmieniona” zmienia wersję playlisty w Spotify', async () => {
    const przed = (await zapytaj('/playlists/pl-poranek', { parametry: { fields: 'snapshot_id' } })).snapshot_id;
    atrapa.scenariusz('playlista-zmieniona', { razy: 1, playlista: 'pl-poranek' });
    const po = (await zapytaj('/playlists/pl-poranek', { parametry: { fields: 'snapshot_id' } })).snapshot_id;
    expect(po).not.toBe(przed);
  });
});

// ---------------------------------------------------------------------------

describe('Atrapa Spotify · błędy, których potrzebują kolejne karty', () => {
  let atrapa;
  const natychmiast = async () => {};

  beforeEach(() => {
    atrapa = wlaczAtrape({ uzytkownik: 'uzytkownik-a' });
    ustawToken('atrapa-token-dostepu');
  });

  afterEach(() => {
    atrapa.wylacz();
    zapomnijToken();
  });

  it('atrapa zna wszystkie scenariusze wymienione w karcie F00', () => {
    expect(SCENARIUSZE).toEqual(expect.arrayContaining([
      'odmowa-uprawnien', 'odmowa-dostepu', 'za-duzo-zapytan', 'przydzial-wyczerpany',
      'blad-zapisu', 'playlista-zmieniona', 'token-wygasl', 'brak-polaczenia',
    ]));
  });

  it('brak połączenia daje komunikat ze specyfikacji, sekcja 9', async () => {
    atrapa.scenariusz('brak-polaczenia');
    await expect(zapytaj('/me')).rejects.toThrow(BladPolaczenia);
    await expect(zapytaj('/me')).rejects.toThrow('Brak połączenia ze Spotify. Sprawdź internet i spróbuj ponownie.');
  });

  it('wygaśnięcie tokenu bez podłączonego odnawiania kończy się „Sesja wygasła”', async () => {
    atrapa.scenariusz('token-wygasl');
    await expect(zapytaj('/me')).rejects.toThrow(BladSesji);
  });

  it('odmowa uprawnień i odmowa dostępu dają błąd dostępu', async () => {
    atrapa.scenariusz('odmowa-uprawnien', { razy: 1 });
    await expect(zapytaj('/me')).rejects.toThrow(BladDostepu);
    atrapa.scenariusz('odmowa-dostepu', { razy: 1 });
    await expect(zapytaj('/me')).rejects.toThrow(BladDostepu);
  });

  it('„za dużo zapytań” jest ponawiane po czasie z nagłówka Retry-After', async () => {
    atrapa.scenariusz('za-duzo-zapytan', { razy: 1 });
    const konto = await zapytaj('/me', { odczekaj: natychmiast });
    expect(konto.id).toBe('uzytkownik-a');
    expect(atrapa.zapytania.filter((z) => z.sciezka === '/v1/me')).toHaveLength(2);
  });

  it('wyczerpany przydział nie jest ponawiany (2.6)', async () => {
    atrapa.scenariusz('przydzial-wyczerpany');
    await expect(zapytaj('/me', { odczekaj: natychmiast })).rejects.toThrow(BladPrzydzialu);
    expect(atrapa.zapytania.filter((z) => z.sciezka === '/v1/me')).toHaveLength(1);
  });

  it('błąd zapisu dotyczy tylko zapytań zmieniających dane', async () => {
    atrapa.scenariusz('blad-zapisu');
    const konto = await zapytaj('/me');
    expect(konto.id).toBe('uzytkownik-a');
    await expect(zapytaj('/playlists/pl-poranek/items', {
      metoda: 'POST',
      cialo: { uris: ['spotify:track:tr-nd-01-w1'], position: 0 },
    })).rejects.toThrow('Nie udało się zapisać zmiany w Spotify.');
  });

  it('testy mogą dopisać do atrapy własny przypadek — np. utwór bez żadnej wersji (F05)', async () => {
    atrapa.dopiszUtwor({
      klucz: 'utwor-bez-wersji',
      utwor: { id: 'tr-test-01', tytul: 'Bez wersji', wykonawcy: ['Nikt'], album: 'Pustka', rok: 2020 },
      wersje: [],
    });
    expect(atrapa.dane.wersje['utwor-bez-wersji']).toEqual([]);
  });
});

// ---------------------------------------------------------------------------

describe('Atrapa odtwarzacza (karta F00, punkt 4)', () => {
  it('przyjmuje „odtwórz” i „zatrzymaj”', async () => {
    const odtwarzacz = utworzAtrapeOdtwarzacza({ premium: true });
    await odtwarzacz.odtworz('spotify:track:tr-nd-01-w1');
    expect(odtwarzacz.stan().odtwarza).toBe(true);
    await odtwarzacz.zatrzymaj();
    expect(odtwarzacz.stan().odtwarza).toBe(false);
    expect(odtwarzacz.stan().polecenia.map((p) => p.polecenie)).toEqual(['odtworz', 'zatrzymaj']);
  });

  it('pozwala zasymulować błąd odtwarzania', async () => {
    const odtwarzacz = utworzAtrapeOdtwarzacza({ premium: true });
    odtwarzacz.ustawBlad('Nie udało się odtworzyć utworu.');
    await expect(odtwarzacz.odtworz('spotify:track:x')).rejects.toThrow('Nie udało się odtworzyć utworu.');
    expect(odtwarzacz.stan().odtwarza).toBe(false);
  });

  it('bez Premium odsłuch jest niemożliwy (A14, F07-KA3)', async () => {
    const odtwarzacz = utworzAtrapeOdtwarzacza({ premium: false });
    await expect(odtwarzacz.odtworz('spotify:track:x')).rejects.toThrow('Premium');
  });
});
