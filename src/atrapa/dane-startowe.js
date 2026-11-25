/**
 * Dane startowe atrapy Spotify — DEC-19, karta F00, sekcja „Dane”.
 *
 * Wszystkie konta, playlisty, utwory i wykonawcy są FIKCYJNE i wymyślone na
 * potrzeby testów. W tym pliku nie ma i nigdy nie może być prawdziwych
 * identyfikatorów Spotify, tokenów ani danych z konta właściciela (poziom P0).
 *
 * Ten plik jest JEDYNYM źródłem liczb dla testów (docs/plan.md, sekcja 6 i P9).
 * Testy liczą oczekiwane wartości z tych danych, a nie z liczby wpisanej w test —
 * dzięki temu po F09 licznik rośnie z 12 na 14 bez podmieniania oczekiwań.
 *
 * Kształt danych odwzorowuje odpowiedzi Spotify Web API (specyfikacja, sekcja 6),
 * bo atrapa podstawia się pod `fetch` (D15), a nie pod warstwę wyżej.
 */

export const KRAJ_KONTA = 'PL';

// ---------------------------------------------------------------------------
// Pule nazw fikcyjnych — służą tylko do wypełnienia dostępnych pozycji.
// ---------------------------------------------------------------------------

const WYKONAWCY = [
  'Ola Wrona', 'Kwartet Mgła', 'Jan Brzoza', 'Lidia Sok', 'Modrzew',
  'Antonina Fala', 'Chłodny Front', 'Zosia Lipa', 'Marek Turkus', 'Sowa i Lis',
  'Kamil Jarzębina', 'Nocny Tramwaj', 'Hania Perz', 'Zespół Łąka', 'Borys Klon',
  'Elektryczne Sarny', 'Iga Szron', 'Paweł Wydma', 'Tercet Kreda', 'Rysiek Pióro',
];

const TYTULY = [
  'Druga strona rzeki', 'Szkło i woda', 'Latarnia w polu', 'Powrót z miasta',
  'Zimowy wiatr', 'Cztery przystanki', 'Dach i gwiazdy', 'List bez adresu',
  'Pusty peron', 'Kamienie w kieszeni', 'Wysoka trawa', 'Mgła nad łąką',
  'Ciepły asfalt', 'Rower we wrześniu', 'Nocna zmiana', 'Światło z okna',
  'Krótka przerwa', 'Daleki sąsiad', 'Linia tramwajowa', 'Pierwszy śnieg',
  'Sól i miód', 'Dwa brzegi', 'Wieczorna kawa', 'Papierowa łódka',
  'Ostatni autobus', 'Suche liście', 'Blisko zera', 'Siedem mostów',
  'Szara godzina', 'Cień wieży',
];

const ALBUMY = [
  'Okna', 'Mapa z pamięci', 'Kilometry', 'Puls', 'Neon', 'Szron',
  'Cisza po deszczu', 'Ostatni kurs', 'Perz', 'Klon', 'Turkus', 'Sierpień bez końca',
];

// ---------------------------------------------------------------------------
// Pomocnicze: budowa utworu w kształcie odpowiedzi Spotify
// ---------------------------------------------------------------------------

/**
 * Buduje obiekt utworu. Pole `is_playable` pojawia się w odpowiedziach Spotify
 * tylko wtedy, gdy zapytanie podało parametr `market` (docs/plan.md, D3) —
 * atrapa pilnuje tego sama i bez `market` zwraca utwór bez tego pola.
 */
export function utwor({ id, tytul, wykonawcy, album, rok, dostepny = true, powod = null }) {
  return {
    type: 'track',
    id,
    uri: `spotify:track:${id}`,
    name: tytul,
    artists: wykonawcy.map((nazwa) => ({ name: nazwa, type: 'artist' })),
    album: { name: album, release_date: String(rok) },
    duration_ms: 180000 + (tytul.length * 1000),
    is_playable: dostepny,
    ...(dostepny ? {} : { restrictions: { reason: powod ?? 'market' } }),
  };
}

/** Plik lokalny użytkownika — nie jest utworem z katalogu Spotify (A8). */
function plikLokalny(id) {
  return {
    type: 'track',
    id: null,
    uri: `spotify:local:${id}`,
    name: 'Nagranie z próby',
    artists: [{ name: 'Plik lokalny', type: 'artist' }],
    album: { name: 'Pliki lokalne', release_date: null },
    duration_ms: 212000,
    is_playable: false,
  };
}

/** Deterministyczny utwór wypełniający — ta sama pozycja daje zawsze ten sam utwór. */
function wypelniacz(prefiks, numer, ziarno) {
  const i = ziarno + numer;
  return utwor({
    id: `tr-${prefiks}-${String(numer).padStart(2, '0')}`,
    tytul: TYTULY[i % TYTULY.length],
    wykonawcy: [WYKONAWCY[(i * 3) % WYKONAWCY.length]],
    album: ALBUMY[(i * 5) % ALBUMY.length],
    rok: 2005 + (i % 20),
    dostepny: true,
  });
}

// ---------------------------------------------------------------------------
// Niedostępne utwory i ich wersje w wyszukiwaniu
//
// Dla każdego niedostępnego utworu wyszukiwanie zwraca od 2 do 5 wersji
// dostępnych oraz co najmniej jedną wersję niedostępną, którą F05 ma odfiltrować.
// Pole `tenSamWykonawca: false` oznacza wersję innego wykonawcy — tylko takie
// wersje istnieją dla „Bieg na ósmą” (Trening 7) i „Droga numer siedem”
// (Podróże 15 i 25), co uruchamia tryb awaryjny z A3 i D6.
// ---------------------------------------------------------------------------

const NIEDOSTEPNE_DEF = {
  'ostatni-deszcz': {
    utwor: { id: 'tr-nd-01', tytul: 'Ostatni deszcz', wykonawcy: ['Ola Wrona'], album: 'Okna', rok: 2011, powod: 'market' },
    wersje: [
      { sufiks: 'Remastered 2019', album: 'Okna (remaster)', rok: 2019, dostepny: true },
      { sufiks: null, album: 'Okna i drzwi', rok: 2016, dostepny: true },
      { sufiks: 'Live', album: 'Na żywo w Trójce', rok: 2013, dostepny: true },
      { sufiks: 'Radio Edit', album: 'Składanka 2012', rok: 2012, dostepny: false },
    ],
  },
  'niebieska-godzina': {
    utwor: { id: 'tr-nd-02', tytul: 'Niebieska godzina', wykonawcy: ['Kwartet Mgła'], album: 'Szkło i woda', rok: 2014, powod: 'market' },
    wersje: [
      { sufiks: null, album: 'Szkło i woda (reedycja)', rok: 2021, dostepny: true },
      { sufiks: 'Live', album: 'Koncert w Starej Hali', rok: 2017, dostepny: true },
      { sufiks: 'Instrumental', album: 'Szkło i woda — dodatki', rok: 2015, dostepny: false },
    ],
  },
  'rozklad-jazdy': {
    utwor: { id: 'tr-nd-03', tytul: 'Rozkład jazdy', wykonawcy: ['Jan Brzoza'], album: 'Mapa z pamięci', rok: 2009, powod: 'market' },
    wersje: [
      { sufiks: 'Remastered 2022', album: 'Mapa z pamięci (remaster)', rok: 2022, dostepny: true },
      { sufiks: null, album: 'Najlepsze lata', rok: 2020, dostepny: true },
      { sufiks: 'Live', album: 'Brzoza na żywo', rok: 2018, dostepny: true },
      { sufiks: 'Wersja akustyczna', album: 'Akustycznie', rok: 2015, dostepny: true },
      { sufiks: null, album: 'Mapa z pamięci (wydanie pierwsze)', rok: 2010, dostepny: true },
      { sufiks: 'Radio Edit', album: 'Radio Hits 2011', rok: 2011, dostepny: false },
    ],
  },
  'bieg-na-osma': {
    // Trening 7 — nie ma żadnej wersji tego samego wykonawcy (DEC-19).
    utwor: { id: 'tr-nd-04', tytul: 'Bieg na ósmą', wykonawcy: ['Chłodny Front'], album: 'Puls', rok: 2016, powod: 'market' },
    wersje: [
      { sufiks: null, wykonawcy: ['Tercet Kreda'], album: 'Przeróbki', rok: 2021, dostepny: true },
      { sufiks: 'Cover', wykonawcy: ['Zespół Łąka'], album: 'Łąka śpiewa innych', rok: 2019, dostepny: true },
      { sufiks: null, wykonawcy: ['Rysiek Pióro'], album: 'Pióro i gitara', rok: 2017, dostepny: true },
      { sufiks: null, wykonawcy: ['Paweł Wydma'], album: 'Wydma Live', rok: 2018, dostepny: false },
    ],
  },
  'twarde-swiatlo': {
    utwor: { id: 'tr-nd-05', tytul: 'Twarde światło', wykonawcy: ['Elektryczne Sarny'], album: 'Neon', rok: 2018, powod: 'market' },
    wersje: [
      { sufiks: 'Remix', album: 'Neon Remixes', rok: 2023, dostepny: true },
      { sufiks: null, album: 'Neon (edycja rozszerzona)', rok: 2020, dostepny: true },
      { sufiks: 'Live', album: 'Sarny na żywo', rok: 2019, dostepny: true },
      { sufiks: 'Wersja singlowa', album: 'Twarde światło', rok: 2018, dostepny: true },
      { sufiks: 'Demo', album: 'Neon — szkice', rok: 2017, dostepny: false },
    ],
  },
  'zanim-zgasnie': {
    utwor: { id: 'tr-nd-06', tytul: 'Zanim zgaśnie', wykonawcy: ['Lidia Sok'], album: 'Druga strona rzeki', rok: 2012, powod: 'market' },
    wersje: [
      { sufiks: null, album: 'Druga strona rzeki (remaster)', rok: 2020, dostepny: true },
      { sufiks: 'Live', album: 'Sok na żywo', rok: 2014, dostepny: true },
      { sufiks: 'Radio Edit', album: 'Przeboje 2013', rok: 2013, dostepny: false },
    ],
  },
  'cienie-na-parkiecie': {
    utwor: { id: 'tr-nd-07', tytul: 'Cienie na parkiecie', wykonawcy: ['Nocny Tramwaj'], album: 'Ostatni kurs', rok: 2015, powod: 'market' },
    wersje: [
      { sufiks: 'Extended Mix', album: 'Ostatni kurs (wersje długie)', rok: 2022, dostepny: true },
      { sufiks: null, album: 'Nocą', rok: 2019, dostepny: true },
      { sufiks: 'Live', album: 'Tramwaj na żywo', rok: 2016, dostepny: true },
      { sufiks: 'Instrumental', album: 'Ostatni kurs — dodatki', rok: 2015, dostepny: false },
    ],
  },
  'sierpien-bez-konca': {
    utwor: { id: 'tr-nd-08', tytul: 'Sierpień bez końca', wykonawcy: ['Antonina Fala'], album: 'Sierpień bez końca', rok: 2013, powod: 'market' },
    wersje: [
      { sufiks: 'Remastered 2024', album: 'Sierpień bez końca (remaster)', rok: 2024, dostepny: true },
      { sufiks: null, album: 'Fala — największe', rok: 2021, dostepny: true },
      { sufiks: 'Live', album: 'Fala na żywo', rok: 2018, dostepny: true },
      { sufiks: 'Wersja akustyczna', album: 'Akustycznie nad wodą', rok: 2016, dostepny: true },
      { sufiks: 'Radio Edit', album: 'Lato 2014', rok: 2014, dostepny: false },
    ],
  },
  'droga-numer-siedem': {
    // Podróże 15 i 25 — ten sam utwór dwa razy, bez wersji tego samego wykonawcy (DEC-19).
    utwor: { id: 'tr-nd-09', tytul: 'Droga numer siedem', wykonawcy: ['Sowa i Lis'], album: 'Kilometry', rok: 2010, powod: 'market' },
    wersje: [
      { sufiks: null, wykonawcy: ['Kamil Jarzębina'], album: 'Trasa', rok: 2020, dostepny: true },
      { sufiks: 'Cover', wykonawcy: ['Zosia Lipa'], album: 'Lipa gra swoje', rok: 2015, dostepny: true },
      { sufiks: null, wykonawcy: ['Modrzew'], album: 'Modrzew w drodze', rok: 2018, dostepny: false },
    ],
  },
  'biala-kartka': {
    utwor: { id: 'tr-nd-10', tytul: 'Biała kartka', wykonawcy: ['Modrzew'], album: 'Cisza po deszczu', rok: 2017, powod: 'market' },
    wersje: [
      { sufiks: null, album: 'Cisza po deszczu (reedycja)', rok: 2023, dostepny: true },
      { sufiks: 'Live', album: 'Modrzew na żywo', rok: 2019, dostepny: true },
      { sufiks: 'Wersja fortepianowa', album: 'Na jeden instrument', rok: 2018, dostepny: true },
      { sufiks: 'Demo', album: 'Szkice', rok: 2016, dostepny: false },
    ],
  },
  'powolny-oddech': {
    utwor: { id: 'tr-nd-11', tytul: 'Powolny oddech', wykonawcy: ['Iga Szron'], album: 'Szron', rok: 2019, powod: 'market' },
    wersje: [
      { sufiks: 'Remastered 2025', album: 'Szron (remaster)', rok: 2025, dostepny: true },
      { sufiks: null, album: 'Szron i sól', rok: 2024, dostepny: true },
      { sufiks: 'Live', album: 'Szron na żywo', rok: 2022, dostepny: true },
      { sufiks: 'Wersja akustyczna', album: 'Akustycznie', rok: 2021, dostepny: true },
      { sufiks: null, album: 'Powolny oddech', rok: 2019, dostepny: true },
      { sufiks: 'Instrumental', album: 'Szron — dodatki', rok: 2020, dostepny: false },
    ],
  },
  'szklany-tramwaj': {
    // Polubione A, pozycja 7. Wersja z 2022 jest już polubiona (A19).
    utwor: { id: 'tr-nd-12', tytul: 'Szklany tramwaj', wykonawcy: ['Hania Perz'], album: 'Perz', rok: 2015, powod: 'market' },
    wersje: [
      { sufiks: null, album: 'Perz (reedycja)', rok: 2022, dostepny: true, jużPolubiona: true },
      { sufiks: 'Live', album: 'Perz na żywo', rok: 2018, dostepny: true },
      { sufiks: 'Remastered 2020', album: 'Perz (remaster)', rok: 2020, dostepny: true },
      { sufiks: 'Radio Edit', album: 'Składanka 2016', rok: 2016, dostepny: false },
    ],
  },
  'mapa-z-pamieci': {
    // Polubione A, pozycja 19.
    utwor: { id: 'tr-nd-13', tytul: 'Mapa z pamięci', wykonawcy: ['Borys Klon'], album: 'Klon', rok: 2011, powod: 'market' },
    wersje: [
      { sufiks: null, album: 'Klon (remaster)', rok: 2021, dostepny: true },
      { sufiks: 'Live', album: 'Klon na żywo', rok: 2014, dostepny: true },
      { sufiks: 'Demo', album: 'Klon — szkice', rok: 2010, dostepny: false },
    ],
  },
  'zimna-woda': {
    // Użytkownik B, playlista „Dojazd”, pozycja 4.
    utwor: { id: 'tr-nd-14', tytul: 'Zimna woda', wykonawcy: ['Marek Turkus'], album: 'Turkus', rok: 2016, powod: 'market' },
    wersje: [
      { sufiks: null, album: 'Turkus (reedycja)', rok: 2023, dostepny: true },
      { sufiks: 'Live', album: 'Turkus na żywo', rok: 2019, dostepny: true },
      { sufiks: 'Remix', album: 'Turkus Remixes', rok: 2021, dostepny: true },
      { sufiks: 'Instrumental', album: 'Turkus — dodatki', rok: 2017, dostepny: false },
    ],
  },
};

/** Buduje utwór niedostępny z definicji. */
function niedostepnyUtwor(klucz) {
  const def = NIEDOSTEPNE_DEF[klucz];
  return utwor({ ...def.utwor, dostepny: false });
}

/** Buduje listę wersji (wyników wyszukiwania) dla niedostępnego utworu. */
function wersjeUtworu(klucz) {
  const def = NIEDOSTEPNE_DEF[klucz];
  return def.wersje.map((w, nr) => {
    const wykonawcy = w.wykonawcy ?? def.utwor.wykonawcy;
    const tytul = w.sufiks ? `${def.utwor.tytul} - ${w.sufiks}` : def.utwor.tytul;
    return utwor({
      id: `${def.utwor.id}-w${nr + 1}`,
      tytul,
      wykonawcy,
      album: w.album,
      rok: w.rok,
      dostepny: w.dostepny,
    });
  });
}

/** Adresy wersji, które mają być już polubione przed uruchomieniem testów (A19). */
function wersjeJuzPolubione(klucz) {
  const def = NIEDOSTEPNE_DEF[klucz];
  return def.wersje
    .map((w, nr) => (w.jużPolubiona ? `spotify:track:${def.utwor.id}-w${nr + 1}` : null))
    .filter(Boolean);
}

// ---------------------------------------------------------------------------
// Układ playlist (DEC-19)
// ---------------------------------------------------------------------------

const UKLAD_PLAYLIST = [
  {
    id: 'pl-poranek', nazwa: 'Poranek', wlasciciel: 'uzytkownik-a', ile: 25, ziarno: 1,
    niedostepne: { 4: 'ostatni-deszcz', 12: 'niebieska-godzina', 20: 'rozklad-jazdy' },
  },
  {
    id: 'pl-trening', nazwa: 'Trening', wlasciciel: 'uzytkownik-a', ile: 25, ziarno: 7,
    niedostepne: { 7: 'bieg-na-osma', 18: 'twarde-swiatlo' },
  },
  {
    id: 'pl-wieczor', nazwa: 'Wieczór', wlasciciel: 'uzytkownik-a', ile: 25, ziarno: 13,
    niedostepne: { 3: 'zanim-zgasnie', 10: 'cienie-na-parkiecie', 23: 'sierpien-bez-konca' },
  },
  {
    id: 'pl-podroze', nazwa: 'Podróże', wlasciciel: 'uzytkownik-a', ile: 25, ziarno: 19,
    // Ten sam utwór na dwóch pozycjach — jeden wiersz na E3, jedna zamiana (A7, DEC-20).
    niedostepne: { 15: 'droga-numer-siedem', 25: 'droga-numer-siedem' },
  },
  {
    id: 'pl-skupienie', nazwa: 'Skupienie', wlasciciel: 'uzytkownik-a', ile: 25, ziarno: 23,
    niedostepne: { 6: 'biala-kartka', 21: 'powolny-oddech' },
    plikLokalnyNa: 13,
  },
  {
    id: 'pl-dojazd', nazwa: 'Dojazd', wlasciciel: 'uzytkownik-b', ile: 10, ziarno: 31,
    niedostepne: { 4: 'zimna-woda' },
  },
  {
    id: 'pl-weekend', nazwa: 'Weekend', wlasciciel: 'uzytkownik-b', ile: 10, ziarno: 37,
    niedostepne: {},
  },
];

/** Szósta playlista Użytkownika A: obserwowana, cudza, bez odczytu utworów (A2, N5). */
const PLAYLISTA_OBSERWOWANA = {
  id: 'pl-uzytkownika-c',
  nazwa: 'Mgła i beton',
  wlasciciel: 'uzytkownik-c',
  obserwuje: ['uzytkownik-a'],
};

function zbudujPlayliste(uklad) {
  const pozycje = [];
  for (let numer = 1; numer <= uklad.ile; numer += 1) {
    if (uklad.plikLokalnyNa === numer) {
      pozycje.push({
        added_at: '2026-03-01T09:00:00Z',
        is_local: true,
        track: plikLokalny(`${uklad.id}-${numer}`),
      });
      continue;
    }
    const klucz = uklad.niedostepne[numer];
    pozycje.push({
      added_at: '2026-03-01T09:00:00Z',
      is_local: false,
      track: klucz ? niedostepnyUtwor(klucz) : wypelniacz(uklad.id.replace('pl-', ''), numer, uklad.ziarno),
    });
  }
  return {
    id: uklad.id,
    name: uklad.nazwa,
    owner: { id: uklad.wlasciciel, display_name: nazwaKonta(uklad.wlasciciel) },
    collaborative: false,
    public: false,
    snapshot_id: `v-${uklad.id}-0001`,
    // Liczbę utworów Spotify podaje w polu `items` (sprawdzone na prawdziwym
    // koncie 25.11.2026 — docs/plan.md 2.17), nie w `tracks`.
    items: { total: uklad.ile },
    _pozycje: pozycje,
    _utworyDoOdczytu: true,
  };
}

function nazwaKonta(id) {
  return {
    'uzytkownik-a': 'Użytkownik A',
    'uzytkownik-b': 'Użytkownik B',
    'uzytkownik-c': 'Użytkownik C',
  }[id];
}

// ---------------------------------------------------------------------------
// Polubione utwory
// ---------------------------------------------------------------------------

/**
 * Polubione Użytkownika A: 30 utworów, niedostępne na pozycjach 7 i 19.
 * Kolejność od najnowszego polubienia (pozycja 1 = najnowsze), bo tak Spotify
 * układa Polubione (A17). Na pozycji 22 stoi wersja zamiennika dla pozycji 7,
 * która jest już polubiona — przypadek z A19.
 */
function polubioneA() {
  const juzPolubione = wersjeJuzPolubione('szklany-tramwaj');
  const wersjeTramwaju = wersjeUtworu('szklany-tramwaj');
  const pozycje = [];
  for (let numer = 1; numer <= 30; numer += 1) {
    let track;
    if (numer === 7) track = niedostepnyUtwor('szklany-tramwaj');
    else if (numer === 19) track = niedostepnyUtwor('mapa-z-pamieci');
    else if (numer === 22) track = wersjeTramwaju.find((w) => juzPolubione.includes(w.uri));
    else track = wypelniacz('polubione-a', numer, 41);
    pozycje.push({
      added_at: dataPolubienia(numer),
      is_local: false,
      track,
    });
  }
  return pozycje;
}

/** Polubione Użytkownika B: krótka lista, bez niedostępnych. */
function polubioneB() {
  const pozycje = [];
  for (let numer = 1; numer <= 8; numer += 1) {
    pozycje.push({ added_at: dataPolubienia(numer), is_local: false, track: wypelniacz('polubione-b', numer, 53) });
  }
  return pozycje;
}

/** Najnowsze polubienie na pozycji 1; każda kolejna pozycja o dzień starsza. */
function dataPolubienia(numer) {
  const dzien = new Date(Date.UTC(2026, 9, 31) - (numer - 1) * 86400000);
  return dzien.toISOString();
}

// ---------------------------------------------------------------------------
// Konta
// ---------------------------------------------------------------------------

const KONTA = {
  'uzytkownik-a': {
    id: 'uzytkownik-a',
    display_name: 'Użytkownik A',
    country: KRAJ_KONTA,
    product: 'premium',
    type: 'user',
    uri: 'spotify:user:uzytkownik-a',
  },
  'uzytkownik-b': {
    id: 'uzytkownik-b',
    display_name: 'Użytkownik B',
    country: KRAJ_KONTA,
    product: 'free',
    type: 'user',
    uri: 'spotify:user:uzytkownik-b',
  },
};

// ---------------------------------------------------------------------------
// Złożenie całości
// ---------------------------------------------------------------------------

/**
 * Zwraca świeży zestaw danych startowych. Każde wywołanie daje nową kopię,
 * więc test, który zapisuje zmiany, nie psuje następnego testu.
 */
export function daneStartowe() {
  const playlisty = UKLAD_PLAYLIST.map(zbudujPlayliste);

  const obserwowana = {
    id: PLAYLISTA_OBSERWOWANA.id,
    name: PLAYLISTA_OBSERWOWANA.nazwa,
    owner: {
      id: PLAYLISTA_OBSERWOWANA.wlasciciel,
      display_name: nazwaKonta(PLAYLISTA_OBSERWOWANA.wlasciciel),
    },
    collaborative: false,
    public: true,
    snapshot_id: 'v-pl-uzytkownika-c-0001',
    // Spotify w trybie deweloperskim nie zwraca liczby utworów cudzej playlisty (A2).
    // Od 25.11.2026 cudze playlisty obserwowane nie pokazują się na E1 (2.16).
    items: null,
    _pozycje: [],
    _utworyDoOdczytu: false,
  };
  playlisty.push(obserwowana);

  const wersje = {};
  for (const klucz of Object.keys(NIEDOSTEPNE_DEF)) {
    wersje[klucz] = wersjeUtworu(klucz);
  }

  return {
    konta: structuredClone(KONTA),
    playlisty,
    // Które playlisty widzi dane konto na E1: własne + obserwowane.
    biblioteka: {
      'uzytkownik-a': ['pl-poranek', 'pl-trening', 'pl-wieczor', 'pl-podroze', 'pl-skupienie', 'pl-uzytkownika-c'],
      'uzytkownik-b': ['pl-dojazd', 'pl-weekend'],
    },
    polubione: {
      'uzytkownik-a': polubioneA(),
      'uzytkownik-b': polubioneB(),
    },
    // Wyniki wyszukiwania wersji, kluczem jest nazwa niedostępnego utworu.
    wersje,
    // Definicje do wglądu w testach (pozycje niedostępnych, pliki lokalne).
    uklad: structuredClone(UKLAD_PLAYLIST),
    obserwowanaId: PLAYLISTA_OBSERWOWANA.id,
  };
}

export { NIEDOSTEPNE_DEF, UKLAD_PLAYLIST, wersjeUtworu, niedostepnyUtwor };
