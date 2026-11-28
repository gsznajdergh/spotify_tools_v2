/**
 * Atrapa Spotify podstawiana pod `fetch` (docs/plan.md, D15).
 *
 * Dzięki podstawieniu na poziomie `fetch` kod aplikacji w testach jest dokładnie
 * tym samym kodem co na produkcji, a wymaganie „żadne wywołanie nie wychodzi poza
 * atrapę” (F00-KA4, N3) wychodzi samo: atrapa odrzuca każdy adres, którego nie zna,
 * i zapisuje go na liście `odrzuconeAdresy`, którą test sprawdza.
 *
 * Atrapa nie zna żadnego prawdziwego konta ani tokenu. Token z nagłówka nie jest
 * nigdzie zapisywany — atrapa sprawdza tylko, że jakiś token przyszedł (N3).
 */

import { daneStartowe, NIEDOSTEPNE_DEF, utwor } from './dane-startowe.js';

/**
 * Domeny Spotify, do których wolno wysłać token i dane konta (N3).
 * Lista, a nie jeden adres, bo od F07 dochodzi Web Playback SDK, który ładuje
 * skrypt z sdk.scdn.co i strumieniuje z serwerów treści (docs/plan.md, 2.7).
 */
export const DOMENY_SPOTIFY = [
  'api.spotify.com',
  'accounts.spotify.com',
  'sdk.scdn.co',
  'open.spotify.com',
  'i.scdn.co',
  'p.scdn.co',
  'audio-fa.scdn.co',
];

const API = 'api.spotify.com';
const KONTA_SPOTIFY = 'accounts.spotify.com';

/**
 * Uprawnienia, które atrapa wpisuje w odpowiedź tokenu — ten sam zestaw,
 * o który prosi aplikacja (`UPRAWNIENIA` w `src/spotify/logowanie.js`).
 * Lista jest przepisana, a nie importowana, żeby atrapa nie zależała od kodu,
 * który sprawdza.
 */
const UPRAWNIENIA_ATRAPY = [
  'playlist-read-private',
  'playlist-read-collaborative',
  'playlist-modify-private',
  'playlist-modify-public',
  'user-read-private',
  // Polubione utwory — dochodzą w karcie F09 (docs/plan.md 2.13, D17).
  'user-library-read',
  'user-library-modify',
  'streaming',
  'user-modify-playback-state',
  'user-read-email',
].join(' ');

/** Nazwy scenariuszy błędów, które atrapa umie zasymulować (karta F00, punkt 3). */
export const SCENARIUSZE = [
  'odmowa-uprawnien',
  'odmowa-dostepu',
  'za-duzo-zapytan',
  'przydzial-wyczerpany',
  'blad-zapisu',
  'playlista-zmieniona',
  'token-wygasl',
  'brak-polaczenia',
];

// ---------------------------------------------------------------------------

function odpowiedz(cialo, { status = 200, naglowki = {} } = {}) {
  return new Response(cialo === null ? null : JSON.stringify(cialo), {
    status,
    headers: { 'content-type': 'application/json', ...naglowki },
  });
}

function blad(status, komunikat, dodatki = {}) {
  return odpowiedz({ error: { status, message: komunikat, ...dodatki } }, { status });
}

function stronicuj(lista, { limit, offset, adres }) {
  const wycinek = lista.slice(offset, offset + limit);
  const kolejny = offset + limit < lista.length
    ? `https://${API}/v1${adres}?limit=${limit}&offset=${offset + limit}`
    : null;
  return { items: wycinek, limit, offset, total: lista.length, next: kolejny, previous: null };
}

/** Usuwa pole `is_playable`, gdy zapytanie nie podało `market` (D3). */
function wedlugMarket(track, market) {
  if (!track) return track;
  if (market) return track;
  const kopia = { ...track };
  delete kopia.is_playable;
  delete kopia.restrictions;
  return kopia;
}

function tytulBazowy(tytul) {
  // Ta sama reguła co w A3: obcinamy dopiski po „ - ” i w nawiasach.
  return tytul.split(' - ')[0].replace(/\s*[([].*$/, '').trim().toLowerCase();
}

// ---------------------------------------------------------------------------

/**
 * Włącza atrapę: podstawia `globalThis.fetch` i zwraca uchwyt do sterowania nią.
 *
 * @param {object} opcje
 * @param {string} opcje.uzytkownik — „uzytkownik-a” (Premium) albo „uzytkownik-b” (bez Premium)
 * @param {object} opcje.dane — gotowy zestaw danych; domyślnie świeże dane startowe
 */
export function wlaczAtrape({ uzytkownik = 'uzytkownik-a', dane = daneStartowe() } = {}) {
  const poprzedniFetch = globalThis.fetch;

  const atrapa = {
    dane,
    uzytkownik,
    /** Każde zapytanie, które atrapa obsłużyła: { metoda, sciezka, parametry }. */
    zapytania: [],
    /** Zapytania zmieniające dane w Spotify (POST / PUT / DELETE). */
    zapisy: [],
    /** Adresy poza domenami Spotify — każdy wpis to błąd testu (N3). */
    odrzuconeAdresy: [],
    /** Czy którekolwiek zapytanie przyszło bez tokenu. */
    bezTokenu: [],
    scenariusze: [],
    /** Uprawnienia w odpowiedzi tokenu; `null` = komplet (`UPRAWNIENIA_ATRAPY`). */
    uprawnienia: null,

    /**
     * Uzbraja scenariusz błędu. `razy: 1` = tylko następne zapytanie.
     *
     * `metoda` dołożona w karcie F09: zapis w Polubionych idzie dwoma
     * zapytaniami na TEN SAM adres `/v1/me/library` — `PUT` dodaje wybraną
     * wersję, `DELETE` usuwa niedostępną. Bez tego filtra nie da się oblać
     * tylko drugiego z nich, a właśnie tego wymaga F09-KA4 (stan z A18).
     * Filtr jest opcjonalny, więc scenariusze z kart F00–F07 działają bez zmian.
     */
    scenariusz(nazwa, {
      razy = Infinity, sciezka = null, playlista = null, metoda = null,
    } = {}) {
      if (!SCENARIUSZE.includes(nazwa)) {
        throw new Error(`Atrapa nie zna scenariusza „${nazwa}”. Dostępne: ${SCENARIUSZE.join(', ')}`);
      }
      atrapa.scenariusze.push({
        nazwa, razy, sciezka, playlista, metoda: metoda ? metoda.toUpperCase() : null,
      });
      return atrapa;
    },

    wyczyscScenariusze() {
      atrapa.scenariusze = [];
      return atrapa;
    },

    /**
     * Dopisuje własny utwór i jego wersje — do przypadków spoza DEC-19
     * (karta F00, punkt 3).
     *
     * Dopisane wersje widzi też `GET /v1/search`: szukanie dopasowuje je po
     * tytule bazowym, tak samo jak wersje z `NIEDOSTEPNE_DEF` (karta F05,
     * „Ochrona danych”: przypadki dopisane w testach).
     */
    dopiszUtwor({ klucz, utwor: opisUtworu, wersje = [] }) {
      atrapa.dane.wersje[klucz] = wersje.map((w, nr) => utwor({ id: `${opisUtworu.id}-w${nr + 1}`, ...w }));
      // Tytuł bazowy utworu, po którym wyszukiwanie znajdzie te wersje.
      atrapa.dane.tytulyDopisane = atrapa.dane.tytulyDopisane ?? {};
      atrapa.dane.tytulyDopisane[klucz] = opisUtworu.tytul;
      return utwor({ ...opisUtworu, dostepny: false });
    },

    wylacz() {
      globalThis.fetch = poprzedniFetch;
    },
  };

  function zuzyjScenariusz(ctx) {
    for (const s of atrapa.scenariusze) {
      if (s.razy <= 0) continue;
      if (s.sciezka && !ctx.sciezka.includes(s.sciezka)) continue;
      if (s.playlista && ctx.idPlaylisty !== s.playlista) continue;
      if (s.metoda && ctx.metoda !== s.metoda) continue;
      s.razy -= 1;
      return s.nazwa;
    }
    return null;
  }

  globalThis.fetch = async function atrapaFetch(zasob, opcje = {}) {
    const adres = typeof zasob === 'string' ? zasob : zasob.url;
    const metoda = (opcje.method ?? (zasob?.method) ?? 'GET').toUpperCase();

    let url;
    try {
      url = new URL(adres);
    } catch {
      atrapa.odrzuconeAdresy.push({ metoda, adres: String(adres) });
      throw new Error(`Atrapa Spotify: nieprawidłowy adres „${adres}”.`);
    }

    // --- Bramka N3: poza domeny Spotify nie wychodzi nic ---
    if (!DOMENY_SPOTIFY.includes(url.hostname)) {
      const opis = `${metoda} ${url.origin}${url.pathname}`;
      atrapa.odrzuconeAdresy.push({ metoda, adres: `${url.origin}${url.pathname}` });
      throw new Error(
        `Atrapa Spotify zablokowała wywołanie poza Spotify: ${opis}. `
        + 'W trybie testów aplikacja nie łączy się z niczym poza atrapą (N3).',
      );
    }

    const sciezka = url.pathname;
    const parametry = Object.fromEntries(url.searchParams.entries());
    const naglowki = new Headers(opcje.headers ?? {});
    const token = naglowki.get('authorization');
    const idPlaylisty = sciezka.match(/^\/v1\/playlists\/([^/]+)/)?.[1] ?? null;

    atrapa.zapytania.push({ metoda, sciezka, parametry });
    if (metoda !== 'GET') atrapa.zapisy.push({ metoda, sciezka, parametry });

    // --- Scenariusze błędów ---
    const scen = zuzyjScenariusz({ sciezka, idPlaylisty, metoda });
    if (scen === 'brak-polaczenia') {
      // Prawdziwy `fetch` przy braku sieci odrzuca obietnicę TypeError-em.
      throw new TypeError('Failed to fetch');
    }
    if (scen === 'token-wygasl') return blad(401, 'The access token expired');
    if (scen === 'odmowa-uprawnien') return blad(403, 'Insufficient client scope');
    if (scen === 'odmowa-dostepu') return blad(403, 'User not registered in the Developer Dashboard');
    if (scen === 'za-duzo-zapytan') {
      return odpowiedz({ error: { status: 429, message: 'API rate limit exceeded' } }, { status: 429, naglowki: { 'retry-after': '3' } });
    }
    if (scen === 'przydzial-wyczerpany') {
      // Przekroczony przydział poznaje się po „reason” w treści (docs/plan.md, 2.6).
      return odpowiedz(
        { error: { status: 429, message: 'Quota exceeded', reason: 'QUOTA_EXCEEDED' } },
        { status: 429, naglowki: { 'retry-after': '3600' } },
      );
    }
    if (scen === 'blad-zapisu' && metoda !== 'GET') return blad(500, 'Server error');
    if (scen === 'playlista-zmieniona' && idPlaylisty) {
      // Ktoś zmienił playlistę w międzyczasie: wersja w Spotify jest inna (A5, D9).
      const pl = atrapa.dane.playlisty.find((p) => p.id === idPlaylisty);
      if (pl) pl.snapshot_id = `${pl.snapshot_id}-zmieniona`;
    }

    // --- Logowanie i odnawianie tokenu (potrzebne od F01) ---
    if (url.hostname === KONTA_SPOTIFY) {
      if (sciezka === '/api/token' && metoda === 'POST') {
        return odpowiedz({
          access_token: 'atrapa-token-dostepu',
          refresh_token: 'atrapa-token-odnawiania',
          token_type: 'Bearer',
          expires_in: 3600,
          // Atrapa przyznaje komplet uprawnień, o które prosi aplikacja —
          // inaczej E4 w trybie atrapy zawsze prosiłby o ponowne logowanie
          // (karta F07). Brak uprawnienia odsłuchu testy ustawiają osobno
          // przez `atrapa.uprawnienia`.
          scope: atrapa.uprawnienia ?? UPRAWNIENIA_ATRAPY,
        });
      }
      if (sciezka === '/authorize') {
        return odpowiedz(null, { status: 302, naglowki: { location: 'http://127.0.0.1:5173/?code=atrapa-kod' } });
      }
      return blad(404, `Atrapa nie obsługuje ${metoda} ${sciezka}`);
    }

    // --- Skrypt odtwarzacza i treści (od F07) ---
    if (url.hostname !== API) {
      return new Response('// atrapa: zasób Spotify', { status: 200, headers: { 'content-type': 'application/javascript' } });
    }

    // --- Web API wymaga tokenu ---
    if (!token) {
      atrapa.bezTokenu.push({ metoda, sciezka });
      return blad(401, 'No token provided');
    }

    const market = parametry.market;
    const limit = Number(parametry.limit ?? 20);
    const offset = Number(parametry.offset ?? 0);
    const konto = atrapa.dane.konta[atrapa.uzytkownik];

    // GET /v1/me
    if (sciezka === '/v1/me' && metoda === 'GET') {
      return odpowiedz(konto);
    }

    // GET /v1/me/playlists
    if (sciezka === '/v1/me/playlists' && metoda === 'GET') {
      if (limit > 50) return blad(400, 'Invalid limit');
      const idy = atrapa.dane.biblioteka[atrapa.uzytkownik] ?? [];
      const lista = idy.map((id) => {
        const { _pozycje, _utworyDoOdczytu, ...meta } = atrapa.dane.playlisty.find((p) => p.id === id);
        return meta;
      });
      return odpowiedz(stronicuj(lista, { limit, offset, adres: '/me/playlists' }));
    }

    // GET /v1/me/tracks — Polubione utwory
    if (sciezka === '/v1/me/tracks' && metoda === 'GET') {
      if (limit > 50) return blad(400, 'Invalid limit');
      const pozycje = (atrapa.dane.polubione[atrapa.uzytkownik] ?? [])
        .map((p) => ({ ...p, track: wedlugMarket(p.track, market) }));
      return odpowiedz(stronicuj(pozycje, { limit, offset, adres: '/me/tracks' }));
    }

    // GET /v1/me/library/contains
    if (sciezka === '/v1/me/library/contains' && metoda === 'GET') {
      const adresy = (parametry.uris ?? '').split(',').filter(Boolean);
      const polubione = atrapa.dane.polubione[atrapa.uzytkownik] ?? [];
      return odpowiedz(adresy.map((a) => polubione.some((p) => p.track?.uri === a)));
    }

    // PUT / DELETE /v1/me/library
    if (sciezka === '/v1/me/library' && (metoda === 'PUT' || metoda === 'DELETE')) {
      const adresy = adresyZZapytania(parametry, opcje.body);
      const polubione = atrapa.dane.polubione[atrapa.uzytkownik] ?? [];
      if (metoda === 'PUT') {
        for (const a of adresy) {
          if (polubione.some((p) => p.track?.uri === a)) continue;
          const track = znajdzUtworPoAdresie(atrapa.dane, a);
          if (!track) return blad(400, 'Invalid track uri');
          // Nowe polubienie trafia na górę listy — tak układa je Spotify (A17).
          polubione.unshift({ added_at: new Date().toISOString(), is_local: false, track });
        }
      } else {
        for (const a of adresy) {
          const nr = polubione.findIndex((p) => p.track?.uri === a);
          if (nr >= 0) polubione.splice(nr, 1);
        }
      }
      return odpowiedz(null, { status: 200 });
    }

    // GET /v1/search
    if (sciezka === '/v1/search' && metoda === 'GET') {
      if (limit > 10) {
        // W trybie deweloperskim maksimum to 10 (docs/plan.md, 2.3).
        return blad(400, 'Invalid limit: max 10 in development mode');
      }
      return odpowiedz(wynikiSzukania(atrapa.dane, parametry, { limit: Number(parametry.limit ?? 5), offset }));
    }

    // --- Playlisty ---
    if (idPlaylisty) {
      const playlista = atrapa.dane.playlisty.find((p) => p.id === idPlaylisty);
      if (!playlista) return blad(404, 'Non existing id');
      const { _pozycje, _utworyDoOdczytu, ...meta } = playlista;

      // GET /v1/playlists/{id}
      if (sciezka === `/v1/playlists/${idPlaylisty}` && metoda === 'GET') {
        return odpowiedz(wybierzPola(meta, parametry.fields));
      }

      // GET /v1/playlists/{id}/items
      if (sciezka === `/v1/playlists/${idPlaylisty}/items` && metoda === 'GET') {
        if (limit > 50) return blad(400, 'Invalid limit');
        if (!_utworyDoOdczytu) {
          // Cudzej playlisty obserwowanej nie da się odczytać w trybie deweloperskim (A2).
          return blad(403, 'Insufficient client scope');
        }
        // Spotify oddaje utwór pozycji w polu `item`, nie `track` (sprawdzone na
        // prawdziwym koncie 25.11.2026 — docs/plan.md 2.17). Wewnątrz atrapy
        // trzymamy go dalej pod nazwą `track`: to jej własny magazyn, a nie
        // kształt API. Przemianowanie dzieje się tutaj, na granicy odpowiedzi.
        const pozycje = _pozycje.map(({ track, ...reszta }) => ({
          ...reszta,
          item: wedlugMarket(track, market),
        }));
        return odpowiedz(stronicuj(pozycje, { limit, offset, adres: `/playlists/${idPlaylisty}/items` }));
      }

      // POST /v1/playlists/{id}/items — dodanie wersji na wskazane pozycje
      if (sciezka === `/v1/playlists/${idPlaylisty}/items` && metoda === 'POST') {
        if (!mozliwaEdycja(playlista, konto)) return blad(403, 'You cannot add tracks to a playlist you do not own');
        const cialo = trescJson(opcje.body);
        const adresy = cialo.uris ?? [];
        if (adresy.length > 100) return blad(400, 'Too many ids requested');
        const pozycja = cialo.position;
        const nowe = adresy.map((a) => {
          const track = znajdzUtworPoAdresie(atrapa.dane, a);
          if (!track) return null;
          return { added_at: new Date().toISOString(), is_local: false, track };
        });
        if (nowe.some((x) => x === null)) return blad(400, 'Invalid track uri');
        if (pozycja === undefined || pozycja === null) _pozycje.push(...nowe);
        else _pozycje.splice(pozycja, 0, ...nowe);
        playlista.snapshot_id = nastepnaWersja(playlista.snapshot_id);
        playlista.items = { total: _pozycje.length };
        return odpowiedz({ snapshot_id: playlista.snapshot_id }, { status: 201 });
      }

      // DELETE /v1/playlists/{id}/items — usunięcie po adresie utworu
      if (sciezka === `/v1/playlists/${idPlaylisty}/items` && metoda === 'DELETE') {
        if (!mozliwaEdycja(playlista, konto)) return blad(403, 'You cannot remove tracks from a playlist you do not own');
        const cialo = trescJson(opcje.body);
        if (cialo.positions) {
          // Spotify nie przyjmuje numerów pozycji przy usuwaniu — pole jest ignorowane
          // (docs/plan.md, 2.4). Atrapa zachowuje się tak samo, żeby błąd nie uciekł.
          delete cialo.positions;
        }
        if (cialo.snapshot_id && cialo.snapshot_id !== playlista.snapshot_id) {
          return blad(409, 'Playlist has changed since it was loaded');
        }
        const adresy = (cialo.items ?? []).map((x) => x.uri);
        for (const a of adresy) {
          // Usunięcie po adresie usuwa WSZYSTKIE wystąpienia utworu na playliście.
          for (let i = _pozycje.length - 1; i >= 0; i -= 1) {
            if (_pozycje[i].track?.uri === a) _pozycje.splice(i, 1);
          }
        }
        playlista.snapshot_id = nastepnaWersja(playlista.snapshot_id);
        playlista.items = { total: _pozycje.length };
        return odpowiedz({ snapshot_id: playlista.snapshot_id });
      }
    }

    return blad(404, `Atrapa nie obsługuje ${metoda} ${sciezka}`);
  };

  return atrapa;
}

// ---------------------------------------------------------------------------
// Pomocnicze
// ---------------------------------------------------------------------------

function mozliwaEdycja(playlista, konto) {
  // Jedyne źródło prawdy dla N5 i A2 (docs/plan.md, D10).
  return playlista.owner.id === konto.id || playlista.collaborative === true;
}

function nastepnaWersja(wersja) {
  const [podstawa, numer] = [wersja.replace(/-(\d+)$/, ''), Number(wersja.match(/-(\d+)$/)?.[1] ?? 0)];
  return `${podstawa}-${String(numer + 1).padStart(4, '0')}`;
}

function trescJson(body) {
  if (!body) return {};
  if (typeof body === 'string') {
    try { return JSON.parse(body); } catch { return {}; }
  }
  return body;
}

function adresyZZapytania(parametry, body) {
  if (parametry.uris) return parametry.uris.split(',').filter(Boolean);
  const cialo = trescJson(body);
  return cialo.uris ?? [];
}

function znajdzUtworPoAdresie(dane, adres) {
  for (const lista of Object.values(dane.wersje)) {
    const znaleziony = lista.find((u) => u.uri === adres);
    if (znaleziony) return znaleziony;
  }
  for (const p of dane.playlisty) {
    const poz = p._pozycje?.find((x) => x.track?.uri === adres);
    if (poz) return poz.track;
  }
  for (const lista of Object.values(dane.polubione)) {
    const poz = lista.find((x) => x.track?.uri === adres);
    if (poz) return poz.track;
  }
  return null;
}

/** Bardzo prosta obsługa parametru `fields`: wybiera pola pierwszego poziomu. */
function wybierzPola(obiekt, fields) {
  if (!fields) return obiekt;
  const nazwy = fields.split(',').map((f) => f.trim().split('(')[0]).filter(Boolean);
  const wynik = {};
  for (const n of nazwy) if (n in obiekt) wynik[n] = obiekt[n];
  return wynik;
}

/**
 * Wyniki wyszukiwania wersji.
 *
 * Atrapa celowo zwraca też wersje NIEDOSTĘPNE, mimo że na prawdziwym koncie
 * parametr `market` zwykle je odfiltruje (docs/plan.md, 2.3). Dzięki temu
 * F05-KA3 — „aplikacja odfiltrowuje wersje niedostępne” — da się sprawdzić testem.
 */
/** Małe litery bez polskich znaków — do porównań w wyszukiwaniu dowolnym. */
function bezZnakow(tekst) {
  return String(tekst ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');
}

/**
 * Wszystkie utwory, które atrapa zna, bez powtórzeń: wersje z wyszukiwania,
 * utwory z playlist i z Polubionych. Pula dla wyszukiwania dowolnego utworu
 * (karta F10) — prawdziwe Spotify przeszukuje cały katalog.
 */
function pulaUtworow(dane) {
  const znane = new Map();
  const dodaj = (u) => { if (u?.uri && u.type !== 'episode' && !u.uri.startsWith('spotify:local:') && !znane.has(u.uri)) znane.set(u.uri, u); };
  for (const lista of Object.values(dane.wersje ?? {})) lista.forEach(dodaj);
  for (const p of dane.playlisty ?? []) (p._pozycje ?? []).forEach((x) => dodaj(x.track));
  for (const lista of Object.values(dane.polubione ?? {})) lista.forEach((x) => dodaj(x.track));
  return [...znane.values()];
}

/**
 * Wyszukiwanie dowolnego utworu (karta F10): zapytanie BEZ filtra `track:`.
 * Sam `artist:"…"` szuka po pierwszym wykonawcy; zwykłe słowa — każde słowo
 * musi wystąpić w tytule albo u wykonawcy, bez wielkości liter i polskich
 * znaków (tak jak w Spotify, które wybacza brak ogonków).
 */
function wynikiDowolne(dane, q) {
  const wykonawca = q.match(/artist:"([^"]+)"/)?.[1] ?? null;
  const pula = pulaUtworow(dane);
  if (wykonawca) {
    const chciany = bezZnakow(wykonawca.trim());
    return pula.filter((u) => bezZnakow(u.artists?.[0]?.name) === chciany);
  }
  const slowa = bezZnakow(q).split(/\s+/).filter(Boolean);
  if (slowa.length === 0) return [];
  return pula.filter((u) => {
    const opis = bezZnakow(`${u.name} ${(u.artists ?? []).map((a) => a.name).join(' ')}`);
    return slowa.every((s) => opis.includes(s));
  });
}

function wynikiSzukania(dane, parametry, { limit, offset }) {
  const q = parametry.q ?? '';
  if (!/track:"/.test(q)) return stronaSzukania(wynikiDowolne(dane, q), { limit, offset });
  const szukanyTytul = q.match(/track:"([^"]+)"/)?.[1] ?? q;
  const szukanyWykonawca = q.match(/artist:"([^"]+)"/)?.[1] ?? null;
  const bazowy = tytulBazowy(szukanyTytul);

  let wszystkie = [];
  for (const [klucz, def] of Object.entries(NIEDOSTEPNE_DEF)) {
    if (tytulBazowy(def.utwor.tytul) !== bazowy) continue;
    wszystkie = dane.wersje[klucz] ?? [];
    break;
  }

  // Utwory dopisane w testach przez `dopiszUtwor` — nie ma ich w DEC-19,
  // a bez nich nie da się sprawdzić przypadków, których dane startowe nie
  // obejmują (np. siedmiu wersji tego samego wykonawcy — F05-KA1).
  if (wszystkie.length === 0) {
    for (const [klucz, tytul] of Object.entries(dane.tytulyDopisane ?? {})) {
      if (tytulBazowy(tytul) !== bazowy) continue;
      wszystkie = dane.wersje[klucz] ?? [];
      break;
    }
  }

  if (szukanyWykonawca) {
    const chciany = szukanyWykonawca.trim().toLowerCase();
    // Wykonawcę uznajemy za tego samego, gdy zgadza się pierwszy wykonawca (A3).
    wszystkie = wszystkie.filter((u) => u.artists[0].name.toLowerCase() === chciany);
  }

  return stronaSzukania(wszystkie, { limit, offset });
}

/** Jedna strona odpowiedzi `GET /v1/search` z listy utworów. */
function stronaSzukania(wszystkie, { limit, offset }) {
  const wycinek = wszystkie.slice(offset, offset + limit);
  return {
    tracks: {
      href: `https://${API}/v1/search`,
      items: wycinek,
      limit,
      offset,
      total: wszystkie.length,
      next: offset + limit < wszystkie.length ? `https://${API}/v1/search?offset=${offset + limit}` : null,
      previous: null,
    },
  };
}
