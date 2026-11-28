/**
 * Zapis zamiany na playliście — jedyne miejsce, które zmienia dane w Spotify
 * (karta F06; docs/plan.md 2.4, 2.5, decyzje D7, D8, D9, D10).
 *
 * Czego Spotify nie ma i co z tego wynika (2.4): nie istnieje operacja
 * „podmień utwór na pozycji N”. Są trzy osobne: `POST` dodaje na wskazaną
 * pozycję, `DELETE` usuwa **po adresie utworu** (numeru pozycji nie przyjmuje),
 * a `PUT` nadpisuje całą playlistę. Dlatego zamiana to:
 *
 *   1. `GET /playlists/{id}?fields=snapshot_id` — czy playlista nie zmieniła się
 *      od wczytania (A5, D9). Różnica → nie zapisujemy niczego.
 *   2. `POST` wybranej wersji na pozycję niedostępnego utworu — a przy
 *      powtórzeniu na każdą z jego pozycji (DEC-20, D8).
 *   3. `DELETE` starego adresu, z `snapshot_id` zwróconym przez `POST`, żeby
 *      i ten krok był zabezpieczony przed zmianą w międzyczasie (D9).
 *
 * Kolejność dodaj → usuń jest celowa (D7): gdy drugi krok zawiedzie, na
 * playliście zostaje jeden utwór za dużo, a nie jeden za mało. To ta sama
 * ochrona, którą N2a nakazuje dla Polubionych. Ten stan ma własny błąd
 * (`BladNiedokonczonejZamiany`) i własny komunikat, bo playlista JEST wtedy
 * zmieniona — nazwanie go „playlista bez zmian” byłoby nieprawdą (F06-KA11).
 *
 * Dlaczego `DELETE` jednym wywołaniem usuwa wszystkie wystąpienia i dlaczego
 * to jest w porządku: usunięcie po adresie zawsze zdejmuje z playlisty każde
 * wystąpienie utworu. Przy powtórzonym utworze (Podróże, pozycje 15 i 25) to
 * jest dokładnie to, czego chce DEC-20 — jedna zamiana obejmuje wszystkie jego
 * wystąpienia na tej playliście. Nic nie może się zgubić w połowie, bo
 * wstawiamy tyle wersji, ile było wystąpień, zanim cokolwiek usuniemy.
 *
 * Zapis nie ponawia się sam (A4): zapytania idą z `ponowienia: 0`, więc 429
 * przy zapisie kończy się błędem, a nie powtórzonym `POST`.
 *
 * Ochrona danych (P0): „możliwa edycja” sprawdzamy po stronie aplikacji, przed
 * wysłaniem czegokolwiek (N5, D10, F06-KA7). Do komunikatów nie trafia nic
 * z konta ani z utworu, a token jedzie tylko tam, gdzie go wysyła
 * `zapytania.js` — w nagłówku (N3).
 */

import { RODZAJ_POZYCJI } from './dostepnosc.js';
import { BladSesji, BladSpotify, BladZmienionejPlaylisty, zapytaj } from './zapytania.js';

/**
 * Zapisu nie wolno wysłać albo nie da się go złożyć — do Spotify nie idzie
 * ani jedno zapytanie. Tak kończy się próba zapisu na cudzej playliście
 * (N5, F06-KA7).
 */
export class BladZablokowanegoZapisu extends BladSpotify {
  constructor(komunikat) {
    super(komunikat);
    this.name = 'BladZablokowanegoZapisu';
  }
}

/**
 * Dodanie przeszło, usunięcie nie: nowa wersja stoi już na playliście, a stary
 * niedostępny utwór został. Trzeci stan zapisu — ani „zapisano”, ani „playlista
 * bez zmian” (F06-KA11).
 *
 * `message` jest techniczny i NIE idzie na ekran: tekst dla użytkownika stoi
 * w karcie F06 i w `src/widoki/e4.js`, a wybiera go `komunikatZapisu`
 * w `src/main.js`.
 */
export class BladNiedokonczonejZamiany extends BladSpotify {
  constructor(numery = [], powod = null) {
    super('Dodanie nowej wersji przeszło, usunięcie starego utworu nie.', {
      status: powod?.status ?? null,
    });
    this.name = 'BladNiedokonczonejZamiany';
    /** Numery pozycji, na których stoi teraz nowa wersja — do komunikatu. */
    this.numery = [...numery];
    /**
     * Błąd, który przerwał zamianę. Potrzebny poza tą klasą, bo przy braku
     * połączenia komunikat musi dostać przycisk „Spróbuj ponownie”, nawet
     * gdy zamiana zatrzymała się już po dodaniu (specyfikacja sekcja 9;
     * znalezisko Z14 z trzeciej tury weryfikacji Fazy C).
     */
    this.przyczyna = powod;
  }
}

/** Blokada N5: playlista bez „możliwa edycja = tak”. */
export const KOMUNIKAT_BRAK_EDYCJI = 'Tej playlisty nie można edytować.';

/** Nie ma czego zamienić: brak wyboru albo utworu już nie ma na playliście. */
export const KOMUNIKAT_NIC_DO_ZAMIANY = 'Nie ma czego zamienić na tej pozycji.';

// ---------------------------------------------------------------------------

/**
 * Czy to ten sam utwór. Po adresie (`spotify:track:…`), bo to po nim Spotify
 * rozpoznaje utwór przy zapisie; gdy adresu nie ma — po identyfikatorze.
 */
function tenSamUtwor(jeden, drugi) {
  if (jeden?.adres && drugi?.adres) return jeden.adres === drugi.adres;
  if (jeden?.id && drugi?.id) return jeden.id === drugi.id;
  return false;
}

/**
 * Numery pozycji, które obejmie jedna zamiana: wszystkie wystąpienia tego
 * utworu na TEJ playliście, rosnąco (A7, DEC-20). Na innych playlistach —
 * osobna zamiana, więc tutaj ich nie ma.
 *
 * @returns {number[]} numery liczone od 1, tak jak widzi je użytkownik
 */
export function numeryDoZamiany(playlista, utwor) {
  return (playlista?.pozycje ?? [])
    .filter((p) => p.rodzaj === RODZAJ_POZYCJI.UTWOR && tenSamUtwor(p.utwor, utwor))
    .map((p) => p.numer)
    .sort((a, b) => a - b);
}

/**
 * Wersja playlisty w Spotify (`snapshot_id`) — podstawa sprawdzenia z A5 (D9).
 * Służy też do odświeżenia wersji po ponownym wczytaniu playlisty.
 */
export async function wersjaPlaylisty(idPlaylisty, { odczekaj } = {}) {
  const odpowiedz = await zapytaj(`/playlists/${idPlaylisty}`, {
    parametry: { fields: 'snapshot_id' },
    ...(odczekaj ? { odczekaj } : {}),
  });
  return odpowiedz?.snapshot_id ?? null;
}

// ---------------------------------------------------------------------------

let trwa = null;

/** Czy zapis właśnie trwa — E4 wyłącza na ten czas „Zapisz”. */
export function czyTrwaZapis() {
  return trwa !== null;
}

/**
 * Co dokładnie zapisujemy: playlista, zamieniany utwór i wybrana wersja.
 *
 * Po tym kluczu rozpoznajemy, że drugie wywołanie to TO SAMO kliknięcie
 * „Zapisz” jeszcze raz, a nie inna zamiana. Bez klucza drugie wywołanie
 * dostawałoby wynik pierwszego zapisu — przy innej pozycji trafiłby on do
 * `nanieszZamiane` dla złej pozycji (znalezisko Z8 z weryfikacji Fazy C).
 */
function kluczZapisu({ playlista, utwor, adresWybranej } = {}) {
  return [playlista?.id ?? '', utwor?.adres ?? '', adresWybranej ?? ''].join('|');
}

/**
 * Zapisuje zamianę jednego niedostępnego utworu na wybraną wersję.
 *
 * Drugie wywołanie tego samego zapisu w trakcie trwania NIE uruchamia drugiego
 * zapisu — oddaje to, co już trwa. Dzięki temu dwa szybkie kliknięcia „Zapisz”
 * dają jedną zamianę (F06-KA5) i da się to sprawdzić testem, bez klikania
 * w przeglądarce. Ta sama ochrona co w `wczytajWszystko()` w `playlisty.js`.
 *
 * „Tego samego” rozstrzyga klucz z `kluczZapisu`: zapis innej pozycji albo
 * innej playlisty jest osobnym zapisem i nie dostaje wyniku poprzedniego.
 * Z interfejsu to dziś nieosiągalne (E4 blokuje przycisk i po udanym zapisie
 * schodzi z ekranu), ale karta F09 doda drugą drogę zapisu.
 *
 * @param {object} opcje
 * @param {object} opcje.playlista — playlista ze stanu E1 (`id`, `mozliwaEdycja`,
 *   `wersja` z wczytania, `pozycje`)
 * @param {object} opcje.utwor — niedostępny utwór, który zamieniamy (model `naUtwor`)
 * @param {string} opcje.adresWybranej — adres wybranej wersji (`spotify:track:…`)
 * @param {Function} [opcje.odczekaj] — wstrzykiwane czekanie (w testach bez zwłoki)
 * @returns {Promise<{numery: number[], wersjaPlaylisty: string|null}>}
 *   `numery` to pozycje, które zamiana objęła — licznik maleje o ich liczbę (N4)
 */
export function zapiszZamiane(opcje) {
  const klucz = kluczZapisu(opcje);
  if (trwa && trwa.klucz === klucz) return trwa.obietnica;

  const obietnica = zapisz(opcje).finally(() => {
    // Sprzątamy tylko po sobie: inny zapis mógł w tym czasie przejąć `trwa`.
    if (trwa?.obietnica === obietnica) trwa = null;
  });
  trwa = { klucz, obietnica };
  return obietnica;
}

/**
 * Błąd dla przerwanego zapisu, dobrany do tego, co zostało na playliście.
 *
 * Gdy nic jeszcze nie zostało dodane, playlista naprawdę jest bez zmian i
 * komunikat z F06-KA3 mówi prawdę — oddajemy pierwotny błąd. Gdy coś już
 * stoi, to trzeci stan z F06-KA11.
 *
 * Wygaśnięcie sesji zostaje błędem sesji nawet wtedy, gdy część wersji już
 * stoi: karta wymaga dialogu „Sesja wygasła” (F01-KA5). To znane ograniczenie
 * — znalezisko Z11 z drugiej tury weryfikacji Fazy C, otwarte.
 */
function przerwanaZamiana(dodane, powod) {
  if (powod instanceof BladSesji) return powod;
  if (dodane.length === 0) return powod;
  return new BladNiedokonczonejZamiany([...dodane].sort((a, b) => a - b), powod);
}

async function zapisz({ playlista, utwor, adresWybranej, odczekaj } = {}) {
  // --- Zanim cokolwiek wyjdzie do Spotify (N5, D10) ---
  if (!playlista?.id) throw new BladZablokowanegoZapisu(KOMUNIKAT_NIC_DO_ZAMIANY);
  if (playlista.mozliwaEdycja !== true) throw new BladZablokowanegoZapisu(KOMUNIKAT_BRAK_EDYCJI);
  if (!adresWybranej || !utwor?.adres) throw new BladZablokowanegoZapisu(KOMUNIKAT_NIC_DO_ZAMIANY);

  const numery = numeryDoZamiany(playlista, utwor);
  if (numery.length === 0) throw new BladZablokowanegoZapisu(KOMUNIKAT_NIC_DO_ZAMIANY);

  // --- Krok 1: czy playlista nie zmieniła się od wczytania (A5, D9) ---
  const teraz = await wersjaPlaylisty(playlista.id, { odczekaj });
  if (playlista.wersja && teraz && teraz !== playlista.wersja) {
    throw new BladZmienionejPlaylisty();
  }

  // --- Krok 2: dodanie wybranej wersji na pozycje niedostępnego utworu ---
  // Od najwyższego numeru w dół: wstawienie przesuwa wszystko, co stoi za nim,
  // więc idąc z góry nie musimy przeliczać numerów, które jeszcze przed nami.
  //
  // `dodane` trzyma numery, na których nowa wersja NAPRAWDĘ stoi w tej chwili.
  // To nie to samo co `numery`: każde wstawienie na niższy numer przesuwa o
  // jedno wszystko, co stoi dalej — więc wersję wstawioną wcześniej, na
  // wyższym numerze. Przy pozycjach 15 i 25 nowe wersje kończą na 15 i 26,
  // dopóki stary utwór nie zostanie usunięty. Komunikat o niedokończonej
  // zamianie musi podać te prawdziwe numery, nie te sprzed zapisu
  // (znalezisko Z10 z drugiej tury weryfikacji Fazy C).
  let wersja = null;
  const dodane = [];
  try {
    for (const numer of [...numery].reverse()) {
      const odpowiedz = await zapytaj(`/playlists/${playlista.id}/items`, {
        metoda: 'POST',
        // Spotify liczy pozycje od zera, użytkownik i model danych — od jednego.
        cialo: { uris: [adresWybranej], position: numer - 1 },
        ponowienia: 0,
        ...(odczekaj ? { odczekaj } : {}),
      });
      wersja = odpowiedz?.snapshot_id ?? wersja;
      for (let i = 0; i < dodane.length; i += 1) dodane[i] += 1;
      dodane.push(numer);
    }
  } catch (powod) {
    // Gdy przy powtórzonym utworze przejdzie pierwsze wstawienie, a padnie
    // drugie, playlista JEST zmieniona — tak samo jak przy nieudanym
    // usuwaniu, więc komunikat musi być ten sam (F06-KA11).
    throw przerwanaZamiana(dodane, powod);
  }

  // --- Krok 3: usunięcie niedostępnego utworu po adresie ---
  // Gdy ten krok zawiedzie, playlista JEST zmieniona: nowa wersja już na niej
  // stoi, a stary utwór został. Nie wolno wtedy powiedzieć „playlista bez
  // zmian” — dlatego osobny błąd, który niesie numery pozycji (F06-KA11,
  // znalezisko Z1 z weryfikacji Fazy C).
  let odpowiedz;
  try {
    odpowiedz = await zapytaj(`/playlists/${playlista.id}/items`, {
      metoda: 'DELETE',
      cialo: {
        items: [{ uri: utwor.adres }],
        ...(wersja ? { snapshot_id: wersja } : {}),
      },
      ponowienia: 0,
      ...(odczekaj ? { odczekaj } : {}),
    });
  } catch (powod) {
    throw przerwanaZamiana(dodane, powod);
  }

  return { numery, wersjaPlaylisty: odpowiedz?.snapshot_id ?? wersja };
}

// ---------------------------------------------------------------------------

/**
 * Nanosi wynik udanej zamiany na wczytane dane.
 *
 * Po zapisie ekrany E1, E2 i E3 pokazują nowy stan bez pytania Spotify
 * o wszystko od nowa: na zamienionych pozycjach stoi wybrana wersja, więc
 * licznik maleje dokładnie o liczbę tych pozycji (N4), a wiersz znika z E3.
 * Numery pozycji i pozostałe pozycje zostają bez zmian (N2).
 *
 * Data dodania nie jest przepisywana: nowy utwór ma w Spotify datę bieżącą
 * (A11), a model danych aplikacji daty pozycji nie trzyma.
 *
 * @param {object} opcje
 * @param {object} opcje.playlista — playlista ze stanu E1 (zmieniana w miejscu)
 * @param {number[]} opcje.numery — pozycje, które objęła zamiana
 * @param {object} opcje.nowyUtwor — wybrana wersja w modelu danych (`naUtwor`)
 * @param {string|null} [opcje.wersjaPlaylisty] — nowy `snapshot_id` z zapisu
 */
export function nanieszZamiane({ playlista, numery = [], nowyUtwor, wersjaPlaylisty: nowaWersja = null } = {}) {
  if (!playlista || !nowyUtwor) return playlista;

  const doZmiany = new Set(numery);
  for (const pozycja of playlista.pozycje ?? []) {
    if (!doZmiany.has(pozycja.numer)) continue;
    // Kopia, nie ten sam obiekt: dwie pozycje nie mogą dzielić jednego utworu.
    pozycja.utwor = { ...nowyUtwor };
    pozycja.rodzaj = RODZAJ_POZYCJI.UTWOR;
  }

  if (nowaWersja) playlista.wersja = nowaWersja;
  return playlista;
}
