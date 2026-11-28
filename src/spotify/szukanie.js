/**
 * Wyszukiwanie dostępnych wersji niedostępnego utworu (karta F05;
 * docs/plan.md sekcja 3 i decyzje D5, D6).
 *
 * Reguła dopasowania (A3):
 * - tytuły porównujemy bez wielkości liter i bez dopisków po „ - ” oraz
 *   w nawiasach („Remastered 2011”, „Live”, „Radio Edit”);
 * - wykonawcę uznajemy za tego samego, gdy zgadza się PIERWSZY wykonawca.
 *
 * Dwa zapytania, nigdy więcej (D5, D6):
 * 1. `track:"<tytuł bazowy>" artist:"<pierwszy wykonawca>"` — do 3 stron po 10
 *    wyników, czyli najwyżej 30; przerywamy wcześniej, gdy mamy już 5 wersji.
 * 2. Tryb awaryjny: to samo zapytanie BEZ `artist:` — uruchamiany tylko wtedy,
 *    gdy pierwsze nie dało ani jednej wersji. W najgorszym razie jedno wejście
 *    na E4 to 6 zapytań.
 *
 * Co wypada z listy:
 * - wersje niedostępne w kraju konta (`is_playable === false`) — na prawdziwym
 *   koncie `market` zwykle odfiltruje je sam, ale filtr zostaje, bo atrapa
 *   celowo je zwraca (docs/plan.md, skutek dla F05-KA3);
 * - sam niedostępny utwór i jego powtórzenia (ten sam adres albo identyfikator);
 * - utwory o innym tytule bazowym, mimo że Spotify je zwróciło.
 *
 * Kolejność: od najnowszego roku wydania (A1, DEC-8); wersja bez roku na końcu.
 * Oddajemy najwyżej 5 (A1).
 *
 * Ochrona danych (P0): w zapytaniu jedzie tylko tytuł i wykonawca utworu.
 * Ten plik nie loguje niczego i nie buduje komunikatów z nazwami — błędy
 * przychodzą gotowe z `zapytania.js` (N3).
 */

import { zapytaj } from './zapytania.js';
import { market } from './playlisty.js';
import { naUtwor } from './dostepnosc.js';

/** Maksimum wyników na stronę w trybie deweloperskim (docs/plan.md, 2.3 i D5). */
export const LIMIT_STRONY = 10;

/** Ile stron najwyżej pobieramy na jedno zapytanie (D5). */
export const MAKS_STRON = 3;

/** Ile wersji pokazuje E4 (A1). */
export const MAKS_WERSJI = 5;

/**
 * Tryb dopasowania zapisywany przy Propozycji zamiennika (specyfikacja,
 * sekcja 6). Od niego zależy ostrzeżenie na E4 (karta F05, punkt 3).
 */
export const TRYB_DOPASOWANIA = {
  TEN_SAM_WYKONAWCA: 'ten sam wykonawca',
  INNY_WYKONAWCA: 'inny wykonawca',
};

/**
 * Tytuł bazowy z A3: bez dopisku po „ - ” i bez nawiasów, bez wielkości liter.
 *
 * „Ostatni deszcz - Remastered 2011” → „ostatni deszcz”
 * „Ostatni deszcz (Live)” → „ostatni deszcz”
 * „Ostatni deszczyk” → „ostatni deszczyk” (to już INNY tytuł — F05-KA4)
 */
export function tytulBazowy(tytul) {
  return String(tytul ?? '')
    .split(' - ')[0]
    .replace(/\s*[([].*$/, '')
    .trim()
    .toLowerCase();
}

/** Czy dwa tytuły to ten sam utwór według A3. */
export function czyTenSamTytul(jeden, drugi) {
  const a = tytulBazowy(jeden);
  return a.length > 0 && a === tytulBazowy(drugi);
}

/** Pierwszy wykonawca utworu w modelu danych (specyfikacja, sekcja 6). */
export function pierwszyWykonawca(utwor) {
  return (utwor?.wykonawcy ?? [])[0] ?? '';
}

/** Czy to ten sam wykonawca według A3: zgadza się pierwszy wykonawca. */
export function czyTenSamWykonawca(jeden, drugi) {
  const a = pierwszyWykonawca(jeden).trim().toLowerCase();
  const b = pierwszyWykonawca(drugi).trim().toLowerCase();
  return a.length > 0 && a === b;
}

/**
 * Czy wynik wyszukiwania to ten sam utwór, który zamieniamy (albo jego
 * powtórzenie na innej playliście). Porównujemy po adresie, a gdy go nie ma —
 * po identyfikatorze.
 */
function tenSamUtwor(jeden, drugi) {
  if (jeden?.adres && drugi?.adres) return jeden.adres === drugi.adres;
  if (jeden?.id && drugi?.id) return jeden.id === drugi.id;
  return false;
}

/**
 * Adres utworu w Spotify do linku „PLAY ON SPOTIFY” (F05-KA6).
 *
 * Prawdziwe Spotify podaje go w `external_urls.spotify`. Gdy go nie ma
 * (atrapa oddaje sam `uri`), składamy adres z identyfikatora — `uri` w postaci
 * `spotify:track:<id>` nie otworzy się w nowej karcie przeglądarki.
 */
export function adresWSpotify(surowy) {
  const zOdpowiedzi = surowy?.external_urls?.spotify;
  if (typeof zOdpowiedzi === 'string' && zOdpowiedzi.length > 0) return zOdpowiedzi;
  const id = surowy?.id;
  return id ? `https://open.spotify.com/track/${id}` : null;
}

/**
 * Kolejność z A1: od najnowszego roku wydania, wersja bez roku na końcu.
 * `sort` w JavaScript jest stabilny, więc wersje z tym samym rokiem zostają
 * w kolejności, w jakiej je oddało Spotify.
 */
export function wedlugRoku(wersje) {
  return [...wersje].sort((a, b) => {
    if (a.rok === null && b.rok === null) return 0;
    if (a.rok === null) return 1;
    if (b.rok === null) return -1;
    return b.rok - a.rok;
  });
}

/**
 * Jedna strona wyników wyszukiwania.
 *
 * @returns {{utwory: object[], jestNastepna: boolean}}
 */
async function strona({ q, konto, offset, odczekaj }) {
  const odpowiedz = await zapytaj('/search', {
    parametry: {
      q,
      type: 'track',
      market: market(konto),
      limit: LIMIT_STRONY,
      offset,
    },
    ...(odczekaj ? { odczekaj } : {}),
  });

  const tracks = odpowiedz?.tracks ?? {};
  return {
    utwory: tracks.items ?? [],
    jestNastepna: Boolean(tracks.next),
  };
}

/**
 * Jedno zapytanie z przeglądaniem stron, aż zbierzemy `MAKS_WERSJI` wersji
 * albo skończą się strony, albo dobijemy do `MAKS_STRON` (D5).
 *
 * @param {boolean} wszystkieStrony — przeglądać wszystkie `MAKS_STRON`, nawet
 *   gdy mamy już 5 (wyszukiwanie dowolnego utworu, karta F10)
 * @param {Function} pasuje — sprawdza jeden wynik; zwraca `true`, gdy wersja
 *   wchodzi na listę. Filtrujemy TUTAJ, a nie po zebraniu wszystkich stron,
 *   żeby licznik „mam już 5” liczył wersje, które naprawdę pokażemy.
 */
async function zbierz({ q, konto, pasuje, odczekaj, wszystkieStrony = false }) {
  const zebrane = [];
  const znane = new Set();

  for (let nr = 0; nr < MAKS_STRON; nr += 1) {
    const { utwory, jestNastepna } = await strona({ q, konto, offset: nr * LIMIT_STRONY, odczekaj });

    for (const surowy of utwory) {
      const wersja = naUtwor(surowy);
      if (!wersja) continue;
      // Ten sam utwór potrafi wrócić na dwóch stronach — liczymy go raz.
      const klucz = wersja.adres ?? wersja.id;
      if (klucz && znane.has(klucz)) continue;
      if (!pasuje(wersja)) continue;
      if (klucz) znane.add(klucz);
      zebrane.push({ ...wersja, adresWSpotify: adresWSpotify(surowy) });
    }

    // Wyszukiwanie dowolnego utworu sortuje dopiero po zebraniu wszystkich
    // stron (karta F10), więc nie przerywa po pierwszych pięciu.
    if (!wszystkieStrony && zebrane.length >= MAKS_WERSJI) break;
    if (!jestNastepna) break;
  }

  return zebrane;
}

/**
 * Propozycje zamiennika dla jednego niedostępnego utworu (specyfikacja,
 * sekcja 6: „Propozycja zamiennika”). Nic nie zapisuje.
 *
 * @param {object} opcje
 * @param {object} opcje.utwor — niedostępny utwór w modelu danych (`naUtwor`)
 * @param {object|null} opcje.konto — dane konta; stąd `market` (D3)
 * @param {Function} [opcje.odczekaj] — wstrzykiwane czekanie po 429 (testy)
 * @returns {Promise<{wersje: object[], tryb: string|null}>}
 *   `tryb` jest `null`, gdy nie ma żadnej wersji.
 */
export async function szukajZamiennikow({ utwor, konto = null, odczekaj } = {}) {
  const bazowy = tytulBazowy(utwor?.tytul);
  if (!bazowy) return { wersje: [], tryb: null };

  const wykonawca = pierwszyWykonawca(utwor);

  // Wspólna część reguły: dostępna wersja o tym samym tytule, która nie jest
  // tym samym utworem, który zamieniamy (F05-KA3).
  const podstawa = (wersja) => wersja.dostepny !== false
    && czyTenSamTytul(wersja.tytul, utwor.tytul)
    && !tenSamUtwor(wersja, utwor);

  // --- Zapytanie 1: ten sam tytuł i ten sam wykonawca (A3, D5) ---
  const zapytanie1 = wykonawca
    ? `track:"${bazowy}" artist:"${wykonawca}"`
    : `track:"${bazowy}"`;

  const tegoSamego = await zbierz({
    q: zapytanie1,
    konto,
    odczekaj,
    pasuje: (wersja) => podstawa(wersja) && czyTenSamWykonawca(wersja, utwor),
  });

  if (tegoSamego.length > 0) {
    return {
      wersje: wedlugRoku(tegoSamego).slice(0, MAKS_WERSJI),
      tryb: TRYB_DOPASOWANIA.TEN_SAM_WYKONAWCA,
    };
  }

  // --- Zapytanie 2: tryb awaryjny — ten sam tytuł, inni wykonawcy (D6) ---
  // Uruchamiamy je dopiero teraz, gdy pierwsze nie dało ani jednej wersji.
  const innych = await zbierz({
    q: `track:"${bazowy}"`,
    konto,
    odczekaj,
    pasuje: podstawa,
  });

  if (innych.length === 0) return { wersje: [], tryb: null };

  return {
    wersje: wedlugRoku(innych).slice(0, MAKS_WERSJI),
    tryb: TRYB_DOPASOWANIA.INNY_WYKONAWCA,
  };
}

// ---------------------------------------------------------------------------
// Wyszukiwanie dowolnego utworu na E4 — „Wyszukaj inny utwór samodzielnie”
// (karta F10, prośba właściciela z 28.11.2026; wzór: prototyp_v5.html).
// ---------------------------------------------------------------------------

/** Ile znaków musi mieć wykonawca albo tytuł, żeby ruszyło wyszukiwanie. */
export const MIN_ZNAKOW_SZUKANIA = 2;

/** Czy któreś z pól ma dość znaków, żeby szukać (prototyp v5: `findReady`). */
export function czyGotoweDoSzukania({ wykonawca = '', tytul = '' } = {}) {
  return Math.max(String(wykonawca).trim().length, String(tytul).trim().length) >= MIN_ZNAKOW_SZUKANIA;
}

/** Cudzysłów zepsułby filtr pola w zapytaniu Spotify — usuwamy go. */
function bezCudzyslowu(tekst) {
  return String(tekst ?? '').replaceAll('"', '').trim();
}

/**
 * Utwory pasujące do wpisanego wykonawcy i tytułu (wystarczy jedno z pól).
 *
 * Tak jak w prototypie v5:
 * 1. Dokładne zapytanie z filtrami pól: `track:"<tytuł>" artist:"<wykonawca>"`.
 * 2. Gdy nic nie zwróci (literówka, brak polskich znaków) — zwykłe wyszukiwanie
 *    słów, a widok dopisuje, że to wyniki przybliżone.
 *
 * Spotify oddaje wyniki według trafności, więc przeglądamy pełne 3 strony
 * po 10 (D5) i dopiero z nich bierzemy 5 najnowszych dostępnych utworów
 * (A1). Wypada sam niedostępny utwór (`pomin`) i utwory z listy `bezTych`
 * (wersje, które E4 już pokazuje wyżej). W najgorszym razie 6 zapytań.
 *
 * Ochrona danych (P0): w zapytaniu jedzie tylko to, co wpisał użytkownik.
 *
 * @returns {Promise<{wyniki: object[], przyblizone: boolean}>}
 */
export async function szukajDowolnych({
  wykonawca = '', tytul = '', pomin = null, bezTych = [], konto = null, odczekaj,
} = {}) {
  if (!czyGotoweDoSzukania({ wykonawca, tytul })) return { wyniki: [], przyblizone: false };

  const w = bezCudzyslowu(wykonawca);
  const t = bezCudzyslowu(tytul);
  const wykluczone = new Set(bezTych.map((x) => x?.adres ?? x?.id).filter(Boolean));

  const pasuje = (utwor) => utwor.dostepny !== false
    && !(pomin && tenSamUtwor(utwor, pomin))
    && !wykluczone.has(utwor.adres ?? utwor.id);

  const dokladne = [t && `track:"${t}"`, w && `artist:"${w}"`].filter(Boolean).join(' ');
  const pierwsze = await zbierz({ q: dokladne, konto, odczekaj, pasuje, wszystkieStrony: true });
  if (pierwsze.length > 0) {
    return { wyniki: wedlugRoku(pierwsze).slice(0, MAKS_WERSJI), przyblizone: false };
  }

  const slowa = [w, t].filter(Boolean).join(' ');
  const drugie = await zbierz({ q: slowa, konto, odczekaj, pasuje, wszystkieStrony: true });
  return { wyniki: wedlugRoku(drugie).slice(0, MAKS_WERSJI), przyblizone: drugie.length > 0 };
}
