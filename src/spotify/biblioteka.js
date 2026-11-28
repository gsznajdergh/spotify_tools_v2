/**
 * Polubione utwory: odczyt i zapis przez punkty biblioteki Spotify
 * (karta F09; docs/plan.md 2.11, decyzja D16).
 *
 * Dlaczego osobny plik, a nie `playlisty.js` i `zamiana.js`: Polubione to
 * w Spotify biblioteka, nie playlista. Inne są punkty API, nie ma `snapshot_id`,
 * a zamiana przebiega w innej kolejności i daje inny wynik (nowa wersja na
 * górze listy, nie na numerze starej). Aplikacja POKAZUJE je jak playlistę
 * (DEC-15), więc odczyt oddaje obiekt w tym samym kształcie, co
 * `wczytajPlaylisty()` — dzięki temu E1, E2 i E3 działają bez żadnego „jeśli to
 * Polubione”. Różnica siedzi wyłącznie w zapisie.
 *
 * Punkty API (przewodnik migracji z lutego 2026 — docs/plan.md 2.11):
 * - `GET /me/tracks` — odczyt, z `market`, `limit` do 50 i stronicowaniem przez
 *   `offset`; każda pozycja ma `added_at`, a kolejność jest od najnowszego
 *   polubienia (A17).
 * - `GET /me/library/contains?uris=…` — czy utwory są w bibliotece; oddaje
 *   tablicę wartości logicznych w kolejności zapytanych adresów.
 * - `PUT /me/library?uris=…` — dodanie, `DELETE /me/library?uris=…` — usunięcie.
 *   Wszystkie trzy przyjmują adresy Spotify (`uris`), nie identyfikatory;
 *   dokumentacja dopuszcza do 40 adresów naraz, a zamiana potrzebuje dwóch.
 *
 * Kolejność zapisu wymuszona przez N2a i A18 (D16):
 *   1. `contains` dla niedostępnego i dla wybranej wersji — jedno zapytanie na
 *      oba adresy. Brak niedostępnego znaczy, że ktoś usunął go w Spotify
 *      w międzyczasie: to odpowiednik A5, więc nie dodajemy nic (F06-KA4).
 *      Obecność wybranej wersji to przypadek A19: tylko usuwamy niedostępną.
 *   2. `PUT` wybranej wersji.
 *   3. Dopiero po potwierdzeniu `DELETE` niedostępnej.
 * Nigdy odwrotnie: gdyby usunięcie poszło pierwsze i padło dodanie, utwór
 * zniknąłby z Polubionych bez zamiennika. Tego zakazuje N2a.
 *
 * Zapis nie ponawia się sam (A4): zapytania idą z `ponowienia: 0`.
 *
 * Ochrona danych (P0): token jedzie wyłącznie w nagłówku, tak jak go wysyła
 * `zapytania.js` (N3). Do komunikatów nie trafia nic z konta ani z utworu —
 * w tym pliku nie ma ani jednego `console`.
 */

import { BladSesji, BladSpotify, BladZmienionejPlaylisty, zapytaj } from './zapytania.js';
import { RODZAJ_POZYCJI, naPozycje } from './dostepnosc.js';
import { market } from './playlisty.js';

/**
 * Identyfikator Polubionych w stanie aplikacji.
 *
 * Nie jest identyfikatorem ze Spotify — biblioteka żadnego nie ma. Stoi
 * w adresie ekranu (`#playlista/polubione`) i w `data-playlista`, więc musi być
 * stały i nie może kolidować z identyfikatorem playlisty Spotify (te są
 * 22-znakowe, złożone z liter i cyfr).
 */
export const ID_POLUBIONYCH = 'polubione';

/** Nazwa na kafelku E1, w ścieżce nawigacji i w kolumnie „Playlista” na E3. */
export const NAZWA_POLUBIONYCH = 'Polubione utwory';

/** Rodzaj z modelu danych (specyfikacja sekcja 6: Playlista → rodzaj). */
export const RODZAJ_POLUBIONE = 'polubione';

/** Największy dopuszczalny rozmiar strony w `GET /me/tracks`. */
export const LIMIT_STRONY = 50;

/** Czy ten obiekt ze stanu E1 to Polubione, a nie zwykła playlista. */
export function czyPolubione(playlista) {
  return playlista?.rodzaj === RODZAJ_POLUBIONE;
}

/**
 * Dodanie wybranej wersji przeszło, usunięcie niedostępnej nie — stan z A18.
 *
 * W Polubionych stoją wtedy oba utwory: nowa wersja na górze, niedostępna na
 * swoim miejscu. Licznik jeszcze nie maleje (F09-KA4), a ponowienie ma usunąć
 * TYLKO niedostępną — nie dodawać wersji po raz drugi.
 *
 * `message` jest techniczny i NIE idzie na ekran: tekst dla użytkownika stoi
 * w A18 i w `src/widoki/e4.js`.
 */
export class BladNieusunietegoUtworu extends BladSpotify {
  constructor(adresNiedostepnego, powod = null) {
    super('Dodanie wybranej wersji przeszło, usunięcie niedostępnego utworu nie.', {
      status: powod?.status ?? null,
    });
    this.name = 'BladNieusunietegoUtworu';
    /** Adres utworu, który został do usunięcia — ponowienie usuwa właśnie jego. */
    this.adresDoUsuniecia = adresNiedostepnego;
    /** Błąd, który przerwał zapis; po braku połączenia komunikat dostaje „Spróbuj ponownie”. */
    this.przyczyna = powod;
  }
}

/** Nie ma czego zamienić: brak wyboru albo brak adresu niedostępnego utworu. */
export const KOMUNIKAT_NIC_DO_ZAMIANY = 'Nie ma czego zamienić w Polubionych utworach.';

/** Zapisu nie da się złożyć — do Spotify nie idzie ani jedno zapytanie. */
export class BladZablokowanegoZapisu extends BladSpotify {
  constructor(komunikat = KOMUNIKAT_NIC_DO_ZAMIANY) {
    super(komunikat);
    this.name = 'BladZablokowanegoZapisu';
  }
}

// ---------------------------------------------------------------------------
// Odczyt
// ---------------------------------------------------------------------------

/**
 * Wczytuje wszystkie strony `GET /me/tracks`.
 *
 * Stronicowanie jest takie samo jak w `playlisty.js`: pytamy, dopóki mamy mniej
 * pozycji niż `total` i dopóki strona cokolwiek zwraca. Pusta strona przerywa
 * pętlę, żeby błąd po stronie Spotify nie zamienił tego w pętlę bez końca.
 *
 * Parametru `fields` tu nie wysyłamy: dokumentacja `GET /me/tracks` go nie
 * wymienia, a wysyłanie parametru, którego punkt nie zna, tylko wprowadza
 * w błąd (ta sama zasada co przy `GET /me/playlists` w `playlisty.js`).
 */
async function wszystkieStrony({ konto, odczekaj, naPostep = null }) {
  const zebrane = [];
  let offset = 0;

  for (;;) {
    const strona = await zapytaj('/me/tracks', {
      parametry: { market: market(konto), limit: LIMIT_STRONY, offset },
      ...(odczekaj ? { odczekaj } : {}),
    });

    const pozycje = strona?.items ?? [];
    zebrane.push(...pozycje);
    const razem = Number.isFinite(strona?.total) ? strona.total : null;

    if (naPostep) naPostep({ wczytane: zebrane.length, razem });

    if (pozycje.length === 0) break;
    if (razem !== null && zebrane.length >= razem) break;
    if (!strona?.next && razem === null) break;

    offset += LIMIT_STRONY;
  }

  return zebrane;
}

/**
 * Polubione utwory konta w kształcie playlisty ze stanu E1.
 *
 * Co jest ustalone na stałe i dlaczego (specyfikacja sekcja 6, A17–A19):
 * - `mozliwaEdycja: true` — własnej biblioteki zawsze można zmienić, więc N5
 *   nigdy tu nie blokuje; „Zamień” i „Zapisz” są dostępne.
 * - `wersja: null` — biblioteka nie ma `snapshot_id`, więc nie ma czego
 *   porównywać przy zapisie. Odpowiednik A5 robi `contains` (D16).
 * - `okladka: null` — biblioteka nie ma okładki; kafelek pokazuje zapas.
 * - kolejność pozycji jest taka, jak oddaje Spotify: od najnowszego polubienia
 *   (A17). Numery liczymy od 1, tak jak widzi je użytkownik — numer jest tu
 *   miejscem na liście, a nie trwałym adresem pozycji jak na playliście.
 *
 * @param {object} opcje
 * @param {object} opcje.konto — konto z `pobierzKonto()`; daje `market` (D3)
 * @param {Function} [opcje.odczekaj] — wstrzykiwane czekanie (w testach bez zwłoki)
 * @param {Function} [opcje.naPostep] — wywoływane po każdej stronie
 * @returns {Promise<object>} Polubione w kształcie playlisty
 */
export async function wczytajPolubione({ konto, odczekaj, naPostep = null } = {}) {
  const surowe = await wszystkieStrony({ konto, odczekaj, naPostep });
  const pozycje = surowe.map((pozycja, nr) => naPozycje(pozycja, nr + 1));

  return {
    id: ID_POLUBIONYCH,
    nazwa: NAZWA_POLUBIONYCH,
    rodzaj: RODZAJ_POLUBIONE,
    liczbaUtworow: pozycje.length,
    okladka: null,
    mozliwaEdycja: true,
    wersja: null,
    wlasciciel: null,
    pozycje,
    wczytana: true,
  };
}

// ---------------------------------------------------------------------------
// Sprawdzenie obecności w bibliotece
// ---------------------------------------------------------------------------

/**
 * Czy podane utwory są w bibliotece (`GET /me/library/contains`).
 *
 * Oddaje tablicę wartości logicznych w kolejności zapytanych adresów. Gdy
 * Spotify odpowie krócej, niż pytaliśmy, brakujące miejsca czytamy jako
 * „nie wiem” → `false`: przy zamianie bezpieczniejsze jest dodać wersję, która
 * już tam jest (Spotify i tak nie zrobi duplikatu), niż pominąć dodanie
 * i usunąć niedostępny utwór bez zamiennika (N2a).
 *
 * @param {string[]} adresy — adresy Spotify (`spotify:track:…`), do 40
 */
export async function czyWBibliotece(adresy, { odczekaj } = {}) {
  const lista = (adresy ?? []).filter(Boolean);
  if (lista.length === 0) return [];

  const odpowiedz = await zapytaj('/me/library/contains', {
    parametry: { uris: lista.join(',') },
    ponowienia: 0,
    ...(odczekaj ? { odczekaj } : {}),
  });

  const wynik = Array.isArray(odpowiedz) ? odpowiedz : [];
  return lista.map((_, nr) => wynik[nr] === true);
}

/** Dodaje utwory do Polubionych (`PUT /me/library`). */
export async function dodajDoPolubionych(adresy, { odczekaj } = {}) {
  const lista = (adresy ?? []).filter(Boolean);
  if (lista.length === 0) return;
  await zapytaj('/me/library', {
    metoda: 'PUT',
    parametry: { uris: lista.join(',') },
    ponowienia: 0,
    ...(odczekaj ? { odczekaj } : {}),
  });
}

/** Usuwa utwory z Polubionych (`DELETE /me/library`). */
export async function usunZPolubionych(adresy, { odczekaj } = {}) {
  const lista = (adresy ?? []).filter(Boolean);
  if (lista.length === 0) return;
  await zapytaj('/me/library', {
    metoda: 'DELETE',
    parametry: { uris: lista.join(',') },
    ponowienia: 0,
    ...(odczekaj ? { odczekaj } : {}),
  });
}

// ---------------------------------------------------------------------------
// Zapis zamiany
// ---------------------------------------------------------------------------

let trwa = null;

/** Czy zapis w Polubionych właśnie trwa — E4 wyłącza na ten czas „Zapisz”. */
export function czyTrwaZapis() {
  return trwa !== null;
}

/**
 * Co dokładnie zapisujemy: zamieniany utwór i wybrana wersja. Po tym kluczu
 * rozpoznajemy, że drugie wywołanie to TO SAMO kliknięcie „Zapisz”, a nie inna
 * zamiana — tak samo jak w `zamiana.js` (znalezisko Z8 z Fazy C dla F06).
 */
function kluczZapisu({ utwor, adresWybranej } = {}) {
  return [ID_POLUBIONYCH, utwor?.adres ?? '', adresWybranej ?? ''].join('|');
}

/**
 * Zamienia niedostępny utwór w Polubionych na wybraną wersję (A17, A18, A19,
 * N2a, D16).
 *
 * Dwa szybkie kliknięcia „Zapisz” dają jedną zamianę (jak F06-KA5): drugie
 * wywołanie w trakcie oddaje zapis już rozpoczęty.
 *
 * @param {object} opcje
 * @param {object} opcje.utwor — niedostępny utwór z Polubionych (model `naUtwor`)
 * @param {string} opcje.adresWybranej — adres wybranej wersji
 * @param {Function} [opcje.odczekaj]
 * @returns {Promise<{adresWybranej: string, adresUsunietego: string, juzBylo: boolean}>}
 *   `juzBylo` to przypadek A19: wersja była już w Polubionych, więc aplikacja
 *   tylko usunęła niedostępną
 */
export function zapiszZamianeWPolubionych(opcje) {
  const klucz = kluczZapisu(opcje);
  if (trwa && trwa.klucz === klucz) return trwa.obietnica;

  const obietnica = zapisz(opcje).finally(() => {
    // Sprzątamy tylko po sobie: inny zapis mógł w tym czasie przejąć `trwa`.
    if (trwa?.obietnica === obietnica) trwa = null;
  });
  trwa = { klucz, obietnica };
  return obietnica;
}

async function zapisz({ utwor, adresWybranej, odczekaj } = {}) {
  // --- Zanim cokolwiek wyjdzie do Spotify ---
  // Plik lokalny nie ma adresu `spotify:track:…`, więc odpada już na tym
  // warunku — tak samo jak na playliście nie ma przy nim „Zamień” (A8).
  if (!adresWybranej || !utwor?.adres) throw new BladZablokowanegoZapisu();

  const adresNiedostepnego = utwor.adres;

  // --- Krok 1: co jest w bibliotece (odpowiednik A5 + obsługa A19) ---
  // Jedno zapytanie na oba adresy: mniej zapytań i jeden spójny obraz stanu.
  const [niedostepnyJest, wybranaJuzJest] = await czyWBibliotece(
    [adresNiedostepnego, adresWybranej],
    { odczekaj },
  );

  if (!niedostepnyJest) {
    // Ktoś usunął ten utwór z Polubionych w międzyczasie. Nie dodajemy nic:
    // inaczej zostałaby nowa wersja bez powodu. Odpowiednik A5 — ekran pokaże
    // komunikat z F06-KA4 i wczyta Polubione ponownie (D16).
    throw new BladZmienionejPlaylisty();
  }

  // --- Krok 2: dodanie wybranej wersji (pomijane w przypadku A19) ---
  if (!wybranaJuzJest) {
    await dodajDoPolubionych([adresWybranej], { odczekaj });
  }

  // --- Krok 3: usunięcie niedostępnego, dopiero po potwierdzeniu kroku 2 ---
  try {
    await usunZPolubionych([adresNiedostepnego], { odczekaj });
  } catch (powod) {
    // Sesja wygasła zostaje błędem sesji: karta wymaga dialogu „Sesja wygasła”
    // (F01-KA5). To samo ograniczenie, co znalezisko Z11 przy F06.
    if (powod instanceof BladSesji) throw powod;
    // Gdy wersji nie dodawaliśmy (A19), w Polubionych nic się nie zmieniło —
    // to zwykły nieudany zapis, a nie stan z A18.
    if (wybranaJuzJest) throw powod;
    throw new BladNieusunietegoUtworu(adresNiedostepnego, powod);
  }

  return { adresWybranej, adresUsunietego: adresNiedostepnego, juzBylo: wybranaJuzJest === true };
}

/**
 * Ponowienie po stanie z A18: usuwa TYLKO niedostępny utwór.
 *
 * Wybrana wersja już stoi w Polubionych, więc dodanie jej po raz drugi byłoby
 * błędem — stąd osobna droga, a nie powtórzenie całego zapisu (A18, F09-KA4).
 */
export async function usunNiedostepnyPoNieudanymUsunieciu(adresNiedostepnego, { odczekaj } = {}) {
  if (!adresNiedostepnego) throw new BladZablokowanegoZapisu();
  await usunZPolubionych([adresNiedostepnego], { odczekaj });
  return { adresUsunietego: adresNiedostepnego };
}

// ---------------------------------------------------------------------------
// Naniesienie wyniku na wczytane dane
// ---------------------------------------------------------------------------

/**
 * Nanosi wynik udanej zamiany na wczytane Polubione — wyjątek od N2 (A17).
 *
 * Na playliście wybrana wersja staje na numerze niedostępnego utworu
 * (`nanieszZamiane` w `zamiana.js`). W Polubionych jest inaczej: Spotify układa
 * je według daty polubienia, a daty polubienia nie da się ustawić (Faza A
 * rozstrzygnęła A17 na NIE — docs/plan.md 2.11). Dlatego nowa wersja ląduje na
 * górze listy, niedostępna znika, a pozostałe utwory zachowują kolejność.
 * Numery przeliczamy od nowa, bo numer w Polubionych to miejsce na liście.
 *
 * Liczba utworów zostaje ta sama: jeden doszedł, jeden zniknął (F09-KA2).
 * W przypadku A19 nic nie dodajemy — wybrana wersja już na liście stoi — więc
 * liczba utworów maleje o 1 (F09-KA5).
 *
 * @param {object} opcje
 * @param {object} opcje.polubione — Polubione ze stanu E1 (zmieniane w miejscu)
 * @param {object} opcje.utwor — usunięty niedostępny utwór (model `naUtwor`)
 * @param {object} opcje.nowyUtwor — wybrana wersja (model `naUtwor`)
 * @param {boolean} [opcje.juzBylo] — przypadek A19: wersji nie dodawaliśmy
 */
export function nanieszZamianeWPolubionych({
  polubione, utwor, nowyUtwor, juzBylo = false,
} = {}) {
  if (!polubione || !utwor?.adres) return polubione;

  const bezNiedostepnego = (polubione.pozycje ?? [])
    .filter((pozycja) => pozycja.utwor?.adres !== utwor.adres);

  // Kopia utworu, nie ten sam obiekt: dwie pozycje nie mogą dzielić jednego
  // utworu (ta sama ostrożność co w `nanieszZamiane`).
  const nowe = juzBylo || !nowyUtwor
    ? bezNiedostepnego
    : [{ numer: 0, rodzaj: RODZAJ_POZYCJI.UTWOR, utwor: { ...nowyUtwor } }, ...bezNiedostepnego];

  polubione.pozycje = nowe.map((pozycja, nr) => ({ ...pozycja, numer: nr + 1 }));
  polubione.liczbaUtworow = polubione.pozycje.length;
  return polubione;
}

/**
 * Nanosi wynik ponowienia z A18: niedostępny utwór znika, nowa wersja zostaje
 * tam, gdzie ją dodało Spotify — na górze. Licznik maleje dopiero teraz
 * (F09-KA4).
 */
export function nanieszUsuniecieNiedostepnego({ polubione, utwor } = {}) {
  if (!polubione || !utwor?.adres) return polubione;
  polubione.pozycje = (polubione.pozycje ?? [])
    .filter((pozycja) => pozycja.utwor?.adres !== utwor.adres)
    .map((pozycja, nr) => ({ ...pozycja, numer: nr + 1 }));
  polubione.liczbaUtworow = polubione.pozycje.length;
  return polubione;
}

/**
 * Nanosi na wczytane dane sam fakt dodania wybranej wersji — stan z A18, gdy
 * usunięcie niedostępnego utworu się nie udało.
 *
 * W Polubionych stoją wtedy oba utwory, więc ekrany mają pokazywać oba:
 * niedostępny na swoim miejscu (licznik bez zmian — N2a, F09-KA4) i nową
 * wersję na górze, bo tam ją wstawiło Spotify (A17).
 */
export function nanieszDodanieWersji({ polubione, nowyUtwor } = {}) {
  if (!polubione || !nowyUtwor?.adres) return polubione;
  // Gdyby wersja już na liście stała, nie dokładamy jej drugi raz.
  if ((polubione.pozycje ?? []).some((p) => p.utwor?.adres === nowyUtwor.adres)) return polubione;

  polubione.pozycje = [
    { numer: 0, rodzaj: RODZAJ_POZYCJI.UTWOR, utwor: { ...nowyUtwor } },
    ...(polubione.pozycje ?? []),
  ].map((pozycja, nr) => ({ ...pozycja, numer: nr + 1 }));
  polubione.liczbaUtworow = polubione.pozycje.length;
  return polubione;
}
