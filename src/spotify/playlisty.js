/**
 * Odczyt playlist i ich pozycji na pełną skalę (karta F02, punkty 1–4).
 *
 * Co tu jest i dlaczego tak:
 * - `GET /me/playlists` i `GET /playlists/{id}/items` ze stronicowaniem po 50
 *   (`limit=50`) i parametrem `fields`, który obcina odpowiedź do pól z modelu
 *   danych — mniej danych w locie i mniej zapytań (docs/plan.md D11).
 * - Parametr `market` = kraj konta przy każdym odczycie utworów. Bez niego
 *   Spotify w ogóle nie zwraca `is_playable` i wszystko wyglądałoby na
 *   niedostępne (D3). Zapas, gdy kraj konta jest pusty: `from_token`.
 * - ZERO zapytań o pojedyncze utwory: wszystko, czego potrzebuje licznik,
 *   przychodzi w odpowiedzi playlisty (D11). Zbiorczego `GET /tracks` Spotify
 *   już nie ma, więc utwór po utworze byłoby nie do użycia przy 12 000 utworów.
 * - Na E1 trafiają tylko playlisty z „możliwa edycja = tak” (D10): własne,
 *   prywatne i publiczne, oraz cudze współtworzone. Cudze obserwowane w ogóle
 *   się nie pokazują — decyzja właściciela z 25.11.2026 (docs/plan.md 2.16),
 *   która zastępuje pokazywanie ich z dopiskiem z A2. I tak nie dałoby się ich
 *   sprawdzić: w trybie deweloperskim Spotify nie oddaje ich utworów.
 * - Postęp liczymy w playlistach („Sprawdzono 12 z 40 playlist”, D12, A6).
 *
 * Obsługa limitu zapytań (429) siedzi w `src/spotify/zapytania.js`: czeka tyle,
 * ile każe nagłówek `Retry-After`, i ponawia dwa razy — czyli trzy próby na to
 * samo zapytanie. Gdy i trzecia się nie uda, przerywamy wczytywanie, ale to, co
 * już wczytane, zostaje i wraca razem z opisem błędu (F02-KA4).
 *
 * Ochrona danych (P0): nazwy playlist i utworów nie trafiają do żadnego
 * komunikatu błędu ani logu — tu nie ma ani jednego `console`.
 */

import {
  BladDostepu,
  BladLimitu,
  BladPolaczenia,
  BladPrzydzialu,
  BladSesji,
  zapytaj,
} from './zapytania.js';
import { licznikNiedostepnych, naPozycje } from './dostepnosc.js';
import { pobierzKonto } from './logowanie.js';

/** Największy dopuszczalny rozmiar strony w Web API. */
export const LIMIT_STRONY = 50;

/** Ile playlist wczytujemy równolegle (docs/plan.md 2.6, szacunek zapytań). */
export const ROWNOLEGLE = 2;

/**
 * Pola pozycji: tylko to, czego potrzebuje licznik, E2 i E3 (D11).
 *
 * Parametru `fields` nie wysyłamy przy `GET /me/playlists` — ten punkt go nie
 * przyjmuje (dokumentacja wymienia tylko `limit` i `offset`), a wysyłanie
 * parametru, którego nie ma w dokumentacji, tylko wprowadza w błąd.
 */
const POLA_UTWORU = 'type,id,uri,name,duration_ms,is_playable,restrictions(reason),artists(name),album(name,release_date)';

export const POLA_POZYCJI = [
  'total,limit,offset,next,',
  // Prosimy o utwór pod oboma nazwami: Spotify w trybie deweloperskim oddaje
  // go w `item`, starsza postać odpowiedzi i atrapa — w `track`. Nazwa, której
  // punkt nie zna, jest pomijana bez błędu (sprawdzone na prawdziwym koncie).
  `items(is_local,item(${POLA_UTWORU}),track(${POLA_UTWORU}))`,
].join('');

/** Zapas z D3, gdy `GET /me` nie podało kraju konta. */
export const MARKET_ZAPASOWY = 'from_token';

/** Kraj konta do parametru `market` (D3). */
export function market(konto) {
  return konto?.kraj || MARKET_ZAPASOWY;
}

/** Liczba utworów playlisty z odpowiedzi Spotify albo `null`, gdy jej nie ma. */
function liczbaZPlaylisty(playlista) {
  for (const pole of [playlista?.items, playlista?.tracks]) {
    if (Number.isFinite(pole?.total)) return pole.total;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Stronicowanie
// ---------------------------------------------------------------------------

/**
 * Wczytuje wszystkie strony jednej listy. Spotify zwraca `total`, więc pytamy
 * dopóki mamy mniej pozycji niż `total` i dopóki strona cokolwiek zwraca.
 *
 * Pusta strona przerywa pętlę — inaczej błąd po stronie Spotify mógłby
 * zamienić stronicowanie w pętlę bez końca.
 */
async function wszystkieStrony(sciezka, { parametry = {}, odczekaj }) {
  const zebrane = [];
  let offset = 0;
  let razem = null;

  for (;;) {
    const strona = await zapytaj(sciezka, {
      parametry: { ...parametry, limit: LIMIT_STRONY, offset },
      ...(odczekaj ? { odczekaj } : {}),
    });

    const pozycje = strona?.items ?? [];
    zebrane.push(...pozycje);
    razem = Number.isFinite(strona?.total) ? strona.total : null;

    if (pozycje.length === 0) break;
    if (razem !== null && zebrane.length >= razem) break;
    if (!strona?.next && razem === null) break;

    offset += LIMIT_STRONY;
  }

  return zebrane;
}

// ---------------------------------------------------------------------------
// Odczyt
// ---------------------------------------------------------------------------

/**
 * Lista playlist konta. Spotify zwraca wszystkie: własne, współtworzone
 * i obserwowane — nie ma parametru, który by je filtrował po stronie serwera.
 *
 * „Możliwa edycja” wyliczamy sami: jestem właścicielem albo playlista jest
 * współtworzona. To jedyne źródło prawdy dla N5 i A2 (D10) — uwaga, nie chodzi
 * o „prywatna”: własna playlista publiczna też jest do edycji, a cudza
 * obserwowana nie jest, nawet gdy jest publiczna.
 *
 * Decyzja właściciela z 25.11.2026 (docs/plan.md 2.16): E1 pokazuje tylko
 * playlisty, które użytkownik może poprawić, więc domyślnie oddajemy właśnie
 * je. Pełną listę (z cudzymi obserwowanymi) zwracamy tylko na wyraźne życzenie
 * — korzysta z tego funkcja zgodności w `src/main.js`, której pilnują testy
 * F00 i N3.
 *
 * @param {boolean} opcje.tylkoDoEdycji — domyślnie `true`
 */
/**
 * Docelowa szerokość okładki na kafelku E1. Kwadrat ma w siatce 180–240 px,
 * a Spotify oddaje okładki w rozmiarach 640, 300 i 60 px: 300 px to ten sam
 * rozmiar, którym Spotify obsługuje własne siatki kafelków, i rozsądny
 * kompromis — 640 px pod kwadrat 180 px to kilkanaście razy więcej pikseli,
 * niż trzeba, a konto może mieć kilkadziesiąt playlist naraz.
 *
 * Gdyby okładki okazały się za miękkie na ekranach o podwójnej gęstości,
 * właściwym rozwiązaniem jest `srcset` z pełną listą z pola `images`,
 * a nie podniesienie tej liczby.
 */
const SZEROKOSC_OKLADKI = 300;

/**
 * Adres okładki playlisty z pola `images` (`GET /me/playlists`).
 *
 * Spotify oddaje kilka rozmiarów tej samej grafiki — dla playlisty z własną
 * okładką jej skany, dla pozostałych mozaikę z okładek utworów, czasem bez
 * podanych wymiarów. Bierzemy najmniejszą, która wystarczy kafelkowi, żeby nie
 * ściągać grafiki 640 px pod kwadrat 180 px; gdy wymiarów nie ma, pierwszą
 * z listy, bo Spotify podaje je od największej.
 *
 * Playlista bez utworów nie ma okładki w ogóle — wtedy `null`, a kafelek
 * pokazuje zapas (design.md sekcja 6, karta F02).
 */
function okladkaPlaylisty(p) {
  const obrazy = Array.isArray(p.images)
    ? p.images.filter((obraz) => typeof obraz?.url === 'string' && obraz.url !== '')
    : [];
  if (obrazy.length === 0) return null;

  const zWymiarem = obrazy
    .filter((obraz) => Number.isFinite(obraz.width))
    .sort((a, b) => a.width - b.width);
  if (zWymiarem.length === 0) return obrazy[0].url;

  const dosc = zWymiarem.find((obraz) => obraz.width >= SZEROKOSC_OKLADKI);
  return (dosc ?? zWymiarem.at(-1)).url;
}

export async function wczytajPlaylisty({ konto, odczekaj, tylkoDoEdycji = true } = {}) {
  const uzytkownik = konto ?? (await pobierzKonto());
  const surowe = await wszystkieStrony('/me/playlists', { odczekaj });

  const wszystkie = surowe.map((p) => ({
    id: p.id,
    nazwa: p.name ?? '',
    // Liczba utworów: Spotify w trybie deweloperskim podaje ją w `items.total`,
    // starsza postać odpowiedzi i atrapa — w `tracks.total` (docs/plan.md 2.17).
    // Gdy nie podaje jej wcale, kafelek liczy pozycje, które wczytaliśmy.
    liczbaUtworow: liczbaZPlaylisty(p),
    // Okładka na kafelek E1 (design.md sekcja 6). `GET /me/playlists` idzie bez
    // parametru `fields`, więc `images` już jest w odpowiedzi — nie trzeba
    // dodatkowego zapytania ani nowego uprawnienia.
    okladka: okladkaPlaylisty(p),
    mozliwaEdycja: p.owner?.id === uzytkownik.id || p.collaborative === true,
    wersja: p.snapshot_id ?? null,
    rodzaj: 'playlista',
    wlasciciel: p.owner?.display_name ?? null,
    pozycje: [],
    wczytana: false,
  }));

  return tylkoDoEdycji ? wszystkie.filter((p) => p.mozliwaEdycja) : wszystkie;
}

/**
 * Pozycje jednej playlisty, wszystkie strony (F02-KA2: także 501. pozycja).
 *
 * Numery pozycji liczymy od 1, tak jak widzi je użytkownik i jak opisuje je
 * specyfikacja (sekcja 6). Spotify liczy od zera — przeliczenie jest tutaj,
 * żeby karty F03 i F06 nie musiały o tym pamiętać.
 */
export async function wczytajPozycje(idPlaylisty, { konto, odczekaj } = {}) {
  const surowe = await wszystkieStrony(`/playlists/${idPlaylisty}/items`, {
    parametry: { market: market(konto), fields: POLA_POZYCJI },
    odczekaj,
  });
  return surowe.map((pozycja, nr) => naPozycje(pozycja, nr + 1));
}

// ---------------------------------------------------------------------------
// Pełne wczytanie dla E1
// ---------------------------------------------------------------------------

/**
 * Błędy, po których nie ma sensu wczytywać dalej: limit zapytań, wyczerpany
 * przydział i brak połączenia. Każdy z nich kończy się komunikatem z
 * przyciskiem „Spróbuj ponownie” (F02-KA4 i przypadki brzegowe karty).
 */
function czyPrzerywa(powod) {
  return powod instanceof BladLimitu
    || powod instanceof BladPrzydzialu
    || powod instanceof BladPolaczenia;
}

let trwa = null;

/** Czy wczytywanie właśnie trwa — E1 wyłącza na ten czas „Odśwież”. */
export function czyTrwaWczytywanie() {
  return trwa !== null;
}

/**
 * Wczytuje wszystko, co pokazuje E1: konto, playlisty, utwory playlist do
 * edycji i licznik niedostępnych.
 *
 * Drugie wywołanie w trakcie wczytywania NIE uruchamia drugiego wczytywania —
 * oddaje to samo, co już trwa (karta F02: „drugie kliknięcie nie uruchamia
 * drugiego wczytywania”). Dzięki temu zabezpieczenie da się sprawdzić testem,
 * bez klikania w przeglądarce.
 *
 * @param {object} opcje
 * @param {Function} opcje.naPostep — wywoływane po każdej playliście:
 *   `{ sprawdzone, wszystkie, licznik }`
 * @param {Function} opcje.odczekaj — wstrzykiwane czekanie (w testach bez zwłoki)
 * @returns {Promise<{konto, playlisty, licznik, blad}>} `blad` to `null` albo
 *   `{ komunikat, ponowienie: true }`; playlisty wczytane przed błędem zostają.
 */
export function wczytajWszystko({ naPostep = null, odczekaj } = {}) {
  if (trwa) return trwa;
  trwa = wczytaj({ naPostep, odczekaj }).finally(() => { trwa = null; });
  return trwa;
}

async function wczytaj({ naPostep, odczekaj }) {
  const konto = await pobierzKonto();
  const playlisty = await wczytajPlaylisty({ konto, odczekaj });

  const wszystkie = playlisty.length;
  let sprawdzone = 0;
  let blad = null;
  let odmowa = null;

  const zglosPostep = () => {
    if (!naPostep) return;
    // Playlisty podajemy od razu: E1 rysuje kafelki już wczytanych playlist,
    // a jeszcze niesprawdzone pokazuje jako skeleton (design.md sekcja 13).
    naPostep({ sprawdzone, wszystkie, licznik: licznikNiedostepnych(playlisty), playlisty });
  };

  zglosPostep();

  // Kolejka numerów playlist do sprawdzenia. Są tu tylko playlisty do edycji
  // (decyzja z 2.16), więc każda dostaje zapytanie o utwory — i każda liczy się
  // do postępu, bo każdą użytkownik widzi na E1 jako kafelek.
  const kolejka = playlisty.map((_, nr) => nr);

  async function pracownik() {
    for (;;) {
      if (blad) return;
      const nr = kolejka.shift();
      if (nr === undefined) return;
      const playlista = playlisty[nr];

      try {
        playlista.pozycje = await wczytajPozycje(playlista.id, { konto, odczekaj });
        playlista.wczytana = true;
      } catch (powod) {
        if (powod instanceof BladSesji) throw powod;
        if (czyPrzerywa(powod)) {
          // Playlisty wczytane do tej pory zostają (F02-KA4).
          blad = { komunikat: powod.message, ponowienie: true };
          return;
        }
        if (powod instanceof BladDostepu) {
          // Playlista, której Spotify nie dało odczytać — pomijamy ją, zamiast
          // psuć całe wczytanie. Powód zapamiętujemy: gdy odmowa dotyczy
          // wszystkich playlist, licznik 0 byłby nieprawdą i trzeba o tym
          // powiedzieć (znalezione na prawdziwym koncie 25.11.2026).
          playlista.pominieta = true;
          playlista.wczytana = true;
          odmowa = powod.message;
        } else {
          blad = { komunikat: powod.message, ponowienie: true };
          return;
        }
      }

      sprawdzone += 1;
      zglosPostep();
    }
  }

  const pracownicy = [];
  for (let i = 0; i < Math.min(ROWNOLEGLE, Math.max(kolejka.length, 1)); i += 1) {
    pracownicy.push(pracownik());
  }
  await Promise.all(pracownicy);

  // Licznik 0 znaczy „sprawdziłem i nie ma”. Jeśli nie udało się odczytać ani
  // jednej playlisty, to nie jest to samo — mówimy o tym wprost.
  if (!blad && odmowa && wszystkie > 0 && playlisty.every((p) => p.pominieta)) {
    blad = { komunikat: odmowa, ponowienie: true };
  }

  return { konto, playlisty, licznik: licznikNiedostepnych(playlisty), blad };
}
