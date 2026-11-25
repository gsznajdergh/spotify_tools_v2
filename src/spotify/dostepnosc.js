/**
 * Reguła „utwór niedostępny”, licznik i pomijanie pozycji, które się nie liczą
 * (karta F02, sekcja „Dane”; docs/plan.md D4 i A8).
 *
 * Czym jest „niedostępny” — rozstrzygnęła Faza A (R1, docs/plan.md 2.2):
 * utwór jest niedostępny, gdy Spotify zwraca `is_playable` równe `false`.
 * Pole pojawia się w odpowiedzi tylko wtedy, gdy zapytanie podało parametr
 * `market` (D3) — o to dba `src/spotify/playlisty.js`. Gdy pola nie ma, nie
 * zgadujemy: traktujemy utwór jako dostępny, bo uznanie wszystkiego za szare
 * byłoby gorsze niż przeoczenie jednego utworu.
 *
 * Powód niedostępności (`restrictions.reason`: `market`, `product`, `explicit`)
 * zapisujemy, ale go nie pokazujemy — w MVP wszystkie trzy traktujemy tak samo,
 * a powód zbieramy, żeby po testach na prawdziwym koncie dało się ocenić, czy
 * trzeba je rozdzielić (D4).
 *
 * Ochrona danych (P0): tu nie ma żadnego logowania ani komunikatów — nazwy
 * playlist i utworów nie trafiają do logów (karta F02, „Ochrona danych”).
 */

/**
 * Utwór z pozycji playlisty.
 *
 * Spotify w trybie deweloperskim trzyma go w polu `item`; starsza postać
 * odpowiedzi (i atrapa z karty F00) używa pola `track`. Czytamy oba, bo kod
 * ma działać i na prawdziwym koncie, i na atrapie — sprawdzone na prawdziwym
 * koncie 25.11.2026 (docs/plan.md 2.17).
 */
export function utworPozycji(pozycja) {
  return pozycja?.item ?? pozycja?.track ?? null;
}

/** Rodzaj pozycji na playliście (specyfikacja, sekcja 6: Pozycja na playliście). */
export const RODZAJ_POZYCJI = {
  UTWOR: 'utwor',
  PLIK_LOKALNY: 'plik-lokalny',
  ODCINEK_PODCASTU: 'odcinek-podcastu',
};

/**
 * Rozpoznaje rodzaj pozycji. Pliki lokalne i odcinki podcastów są pomijane
 * w liczniku i nie mają „Zamień” (A8).
 */
export function rodzajPozycji(pozycja) {
  if (!pozycja) return RODZAJ_POZYCJI.UTWOR;
  const utwor = utworPozycji(pozycja);
  if (pozycja.is_local === true) return RODZAJ_POZYCJI.PLIK_LOKALNY;
  if (typeof utwor?.uri === 'string' && utwor.uri.startsWith('spotify:local:')) {
    return RODZAJ_POZYCJI.PLIK_LOKALNY;
  }
  // Odcinek podcastu Spotify oznacza na dwa sposoby: rodzajem i osobnym polem.
  if (utwor?.type === 'episode' || utwor?.episode === true) return RODZAJ_POZYCJI.ODCINEK_PODCASTU;
  return RODZAJ_POZYCJI.UTWOR;
}

/** Reguła z D4: niedostępny = `is_playable` równe `false`. */
export function czyNiedostepny(utwor) {
  return utwor?.is_playable === false;
}

/** Powód niedostępności do zapisania — nie pokazujemy go użytkownikowi (D4). */
export function powodNiedostepnosci(utwor) {
  return utwor?.restrictions?.reason ?? null;
}

/**
 * Czy pozycja wchodzi do licznika: musi być zwykłym utworem (nie plikiem
 * lokalnym i nie odcinkiem podcastu — A8) i musi być niedostępna (D4).
 */
export function czyLiczySieDoLicznika(pozycja) {
  if (rodzajPozycji(pozycja) !== RODZAJ_POZYCJI.UTWOR) return false;
  return czyNiedostepny(utworPozycji(pozycja));
}

/**
 * Przepisuje utwór z odpowiedzi Spotify na model danych ze specyfikacji
 * (sekcja 6: Utwór). Bez pól, których aplikacja nie potrzebuje.
 */
export function naUtwor(utwor) {
  if (!utwor) return null;
  const rok = Number(String(utwor.album?.release_date ?? '').slice(0, 4));
  return {
    id: utwor.id ?? null,
    adres: utwor.uri ?? null,
    tytul: utwor.name ?? '',
    wykonawcy: (utwor.artists ?? []).map((w) => w.name),
    album: utwor.album?.name ?? '',
    rok: Number.isFinite(rok) && rok > 0 ? rok : null,
    dostepny: !czyNiedostepny(utwor),
    powodNiedostepnosci: powodNiedostepnosci(utwor),
    czasMs: utwor.duration_ms ?? null,
  };
}

/**
 * Przepisuje jedną pozycję playlisty na model danych (sekcja 6: Pozycja).
 *
 * @param {object} pozycja — pozycja z odpowiedzi Spotify
 * @param {number} numer — numer pozycji liczony od 1 (Spotify liczy od zera)
 */
export function naPozycje(pozycja, numer) {
  return {
    numer,
    rodzaj: rodzajPozycji(pozycja),
    utwor: naUtwor(utworPozycji(pozycja)),
  };
}

/**
 * Niedostępne pozycje jednej playlisty — podstawa licznika, a od karty F03
 * także listy na E2 i E3.
 *
 * Playlista, której nie można edytować, nie wchodzi do licznika ani do listy
 * (A2): nie ma tam czego poprawić.
 */
export function niedostepnePozycje(playlista) {
  if (!playlista?.mozliwaEdycja) return [];
  return (playlista.pozycje ?? []).filter(
    (p) => p.rodzaj === RODZAJ_POZYCJI.UTWOR && p.utwor?.dostepny === false,
  );
}

/**
 * Licznik z karty F02: liczba POZYCJI (nie wierszy) z utworem niedostępnym na
 * playlistach z „możliwa edycja = tak”, bez plików lokalnych i odcinków
 * podcastów (A2, A8). Wyliczany, nigdy nie zapisywany.
 *
 * Powtórzony utwór liczy się tyle razy, ile razy stoi na playliście — dlatego
 * na danych startowych wychodzi 12 przy 11 wierszach na E3 (F02-KA1, F03-KA4).
 */
export function licznikNiedostepnych(playlisty = []) {
  let licznik = 0;
  for (const playlista of playlisty) licznik += niedostepnePozycje(playlista).length;
  return licznik;
}
