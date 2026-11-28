/**
 * Start aplikacji i prosty router na adresach z „#” (docs/plan.md, sekcja 3).
 *
 * Po karcie F01 ekran E0 naprawdę loguje: przycisk prowadzi na stronę Spotify
 * z listą uprawnień, powrót wymienia kod na token (PKCE), a „Wyloguj” czyści
 * pamięć karty i wraca na E0. Po karcie F02 E1 wczytuje wszystkie playlisty
 * i utwory playlist do edycji, pokazuje postęp w trakcie i licznik
 * niedostępnych na przycisku. Po karcie F03 działają E2 i E3, a po karcie F05
 * E4 pokazuje do 5 dostępnych wersji niedostępnego utworu i pozwala wybrać
 * jedną. Po karcie F06 „Zapisz” naprawdę zapisuje: wybrana wersja staje na
 * pozycjach niedostępnego utworu, ekran wraca tam, skąd przyszedł użytkownik,
 * z komunikatem o sukcesie, a licznik maleje o liczbę zamienionych pozycji.
 * Po karcie F07 na E4 działa odsłuch jak w prototypie v5: ▶ przy wersji gra ją
 * przez Web Playback SDK, a pasek na dole ekranu daje pauzę, przewijanie
 * o ±10 s i suwakiem oraz ■. Zejście z E4 zatrzymuje odtwarzanie. Odsłuch nie
 * zmienia wyboru i nic nie zapisuje (N1).
 *
 * Po karcie F09 na początku E1 stoi kafelek „Polubione utwory”, ich niedostępne
 * utwory liczą się do licznika, a zamiana w Polubionych idzie osobną drogą:
 * najpierw dodanie wybranej wersji, dopiero po potwierdzeniu usunięcie
 * niedostępnej (N2a). Nowa wersja ląduje na górze listy, bo tak Spotify układa
 * Polubione (A17) — E4 mówi o tym przed zapisem.
 *
 * Tryb atrapy (zmienna VITE_TRYB_ATRAPY=tak) podstawia atrapę Spotify pod
 * `fetch` i nie wychodzi z przeglądarki: zamiast przejścia na stronę Spotify
 * aplikacja sama wraca na własny adres z fikcyjnym kodem, więc dalej idzie
 * dokładnie tą samą ścieżką co na produkcji. Konto fikcyjne wybiera się na E0.
 */

import {
  BladDostepu,
  BladKontaSpozaListy,
  BladLimitu,
  BladPolaczenia,
  BladPrzydzialu,
  BladSesji,
  BladSpotify,
  BladZmienionejPlaylisty,
  zapytaj,
} from './spotify/zapytania.js';
import {
  czyZalogowany,
  kontoWSesji,
  odbierzPowrot,
  pobierzKonto,
  przywrocSesje,
  stanLogowania,
  ustawKonfiguracje,
  wyloguj,
  zalogujPrzezSpotify,
  przygotujLogowanie,
  adresPowrotu,
  czyMaUprawnieniaOdsluchu,
  tokenDlaOdtwarzacza,
} from './spotify/logowanie.js';
import {
  czyTrwaWczytywanie,
  wczytajPlaylisty,
  wczytajPozycje,
  wczytajWszystko,
} from './spotify/playlisty.js';
import { licznikNiedostepnych } from './spotify/dostepnosc.js';
import {
  BladNieusunietegoUtworu,
  czyPolubione,
  nanieszDodanieWersji,
  nanieszUsuniecieNiedostepnego,
  nanieszZamianeWPolubionych,
  usunNiedostepnyPoNieudanymUsunieciu,
  wczytajPolubione,
  zapiszZamianeWPolubionych,
} from './spotify/biblioteka.js';
import {
  SKOK_PRZEWIJANIA_MS,
  czyOdsluchMozliwy,
  czySilnikPodstawiony,
  odswiezPozycje,
  odtworzWersje,
  przelaczPauze,
  przewinDo,
  przewinO,
  silnikNaAtrapie,
  silnikSdk,
  stanOdsluchu,
  ustawFabrykeSilnika,
  ustawSilnikOdsluchu,
  ustawSluchaczaOdsluchu,
  zacznijPrzewijanie,
  zatrzymajOdsluch,
} from './spotify/odtwarzacz.js';
import { czyGotoweDoSzukania, szukajDowolnych, szukajZamiennikow } from './spotify/szukanie.js';
import {
  BladNiedokonczonejZamiany,
  BladZablokowanegoZapisu,
  nanieszZamiane,
  wersjaPlaylisty,
  zapiszZamiane,
} from './spotify/zamiana.js';
import { widokE0 } from './widoki/e0.js';
import { widokE1 } from './widoki/e1.js';
import { widokE2 } from './widoki/e2.js';
import { widokE3 } from './widoki/e3.js';
import {
  adresPowrotu as adresEkranuZrodlowego,
  komunikatNiedokonczonejZamiany,
  ETYKIETA_USUN_NIEDOSTEPNY,
  KOMUNIKAT_NIEUSUNIETY_UTWOR,
  KOMUNIKAT_BLEDU_SZUKANIA,
  KOMUNIKAT_BLEDU_SZUKANIA_UTWOROW,
  KOMUNIKAT_BLEDU_ZAPISU,
  KOMUNIKAT_PLAYLISTA_ZMIENIONA,
  formatCzasu,
  kluczWersji,
  widokE4,
} from './widoki/e4.js';
import {
  dialogSesjaWygasla,
  KOMUNIKAT_WERSJA_JUZ_POLUBIONA,
  KOMUNIKAT_ZAPISANO,
  KOMUNIKATY_LOGOWANIA,
} from './widoki/sesja.js';

/** Czy aplikacja działa na atrapie. */
export function trybAtrapy() {
  const zmienne = typeof import.meta !== 'undefined' ? (import.meta.env ?? {}) : {};
  return String(zmienne.VITE_TRYB_ATRAPY ?? '').toLowerCase() === 'tak';
}

/** Stan ekranu logowania: co pokazać nad przyciskiem po nieudanej próbie. */
const stanLogowaniaNaEkranie = { blad: null, ponownie: false };

let atrapaUchwyt = null;
let kontoAtrapy = 'uzytkownik-a';

/**
 * Sam odczyt listy playlist, bez utworów — tyle, ile potrzebował szkielet
 * z karty F00 (F00-KA1).
 *
 * Karta F02 przeniosła odczyt do `src/spotify/playlisty.js` (stronicowanie,
 * `market`, `fields`, postęp, licznik), ale ta funkcja zostaje jako cienka
 * nakładka: sprawdzają ją testy F00 i N3, a AGENTS.md zabrania zmieniać
 * oczekiwany wynik istniejącego testu. Dlatego oddaje PEŁNĄ listę playlist,
 * z cudzymi obserwowanymi — żywy ekran E1 pokazuje od 25.11.2026 tylko
 * playlisty do edycji (docs/plan.md 2.16) i chodzi inną drogą:
 * `wczytajWszystko()`.
 */
export async function wczytajPlaylistyDoSzkieletu() {
  const konto = await pobierzKonto();
  const playlisty = await wczytajPlaylisty({ konto, tylkoDoEdycji: false });
  return { konto, playlisty };
}

/**
 * Czy przełącznik „Tylko playlisty z niedostępnymi utworami” startuje
 * zaznaczony (karta F02 punkt 5, prośba właściciela z 28.11.2026).
 */
export const FILTR_E1_DOMYSLNIE = true;

/** Stan ekranu E1 między odrysowaniami (karta F02). */
const stanE1 = {
  /**
   * Lista pokazywana na E1 — od karty F09 na jej początku stoją Polubione
   * utwory (karta F09 punkt 1). Trzyma je także `polubione`, bo zapis
   * w Polubionych chodzi inną drogą niż zapis na playliście.
   */
  playlisty: [],
  polubione: null,
  licznik: 0,
  wczytywanie: null,
  blad: null,
  /**
   * Przełącznik „Tylko playlisty z niedostępnymi utworami” — domyślnie
   * zaznaczony (karta F02 punkt 5, prośba właściciela z 28.11.2026). Trzymany
   * tylko w pamięci strony: po przeładowaniu wraca do zaznaczonego.
   */
  tylkoZNiedostepnymi: FILTR_E1_DOMYSLNIE,
};

/**
 * Lista dla E1: Polubione na początku, potem playlisty (karta F09 punkt 1).
 *
 * Polubione przychodzą w kształcie playlisty (`wczytajPolubione`), więc E1, E2
 * i E3 nie potrzebują ani jednego „jeśli to Polubione”, a licznik liczy je tą
 * samą funkcją co playlisty (F09-KA1). Osobne jest tylko to, co musi być
 * osobne: punkty API i kolejność zapisu (`src/spotify/biblioteka.js`).
 */
function zlozListe(polubione, playlisty = []) {
  return polubione ? [polubione, ...playlisty] : [...playlisty];
}

/** Licznik z tego, co widzi użytkownik na E1 — razem z Polubionymi (F09-KA1, N4). */
function odswiezLicznik() {
  stanE1.licznik = licznikNiedostepnych(stanE1.playlisty);
}

/** Czyści ekran E1 — wywoływane przy wylogowaniu (A10, N6). */
export function zapomnijStanE1() {
  stanE1.playlisty = [];
  stanE1.polubione = null;
  stanE1.licznik = 0;
  stanE1.wczytywanie = null;
  stanE1.blad = null;
  stanE1.tylkoZNiedostepnymi = FILTR_E1_DOMYSLNIE;
}

/**
 * Przełącznik na E1 zmienił stan (karta F02 punkt 5). Tylko odrysowuje siatkę
 * z tym, co już wczytane — nie pyta Spotify ponownie. Fokus wraca na
 * przełącznik, bo odrysowanie podmienia cały HTML ekranu.
 */
export function ustawFiltrE1(element, tylkoZNiedostepnymi) {
  stanE1.tylkoZNiedostepnymi = Boolean(tylkoZNiedostepnymi);
  rysujE1(element);
  element.querySelector?.('[data-akcja="tylko-niedostepne"]')?.focus();
}

/**
 * Stan ekranu E4 między odrysowaniami (karta F05).
 *
 * `klucz` to „<id playlisty>/<numer>” — po nim rozpoznajemy, że użytkownik
 * wszedł na INNĄ pozycję i trzeba szukać od nowa. `szukano` pilnuje, żeby
 * każde odrysowanie ekranu (np. po „wstecz”) nie wysyłało zapytań ponownie.
 * `wybrana` startuje pusta: żadna wersja nie jest zaznaczona domyślnie (A1).
 * `zapisywanie` i `bladZapisu` dochodzą z kartą F06: pierwsze wyłącza
 * „Zapisz” na czas zapisu, drugie trzyma komunikat nieudanego zapisu.
 */
const stanE4 = {
  klucz: null,
  utwor: null,
  wersje: [],
  tryb: null,
  szukanie: false,
  szukano: false,
  blad: null,
  wybrana: null,
  zapisywanie: false,
  bladZapisu: null,
  /**
   * Adres niedostępnego utworu, który został do usunięcia w Polubionych —
   * stan z A18, gdy dodanie wersji przeszło, a usunięcie nie. Ponowienie usuwa
   * tylko jego, bez dodawania wersji po raz drugi (karta F09, F09-KA4).
   */
  doUsuniecia: null,
  /** Sekcja „Wyszukaj inny utwór samodzielnie” (karta F10). */
  reczne: nowySzukanieReczne(),
};

/**
 * Pusty stan wyszukiwania ręcznego na E4 (karta F10, prototyp v5).
 *
 * `numer` rośnie z każdym wyszukiwaniem — wynik, który przyjdzie po nowszym
 * zapytaniu, odrzucamy. `zapytanie` to ostatnio wysłane „wykonawca + tytuł”:
 * to samo zapytanie drugi raz nie idzie do Spotify (R4).
 */
function nowySzukanieReczne() {
  return {
    wykonawca: '', tytul: '', stan: 'bezczynne', wyniki: [], przyblizone: false, blad: null,
    numer: 0, zapytanie: '', zegar: null,
  };
}

/** Opóźnienie od ostatniego znaku do wyszukiwania (prototyp v5: 500 ms). */
export const OPOZNIENIE_SZUKANIA_MS = 500;

/**
 * Komunikat o udanej zamianie dla ekranu, na który wracamy (karta F06 punkt 4).
 *
 * Toast pokazuje się raz: pierwsze odrysowanie E2 albo E3 po zapisie go zabiera
 * (`pobierzSukces`), więc „wstecz” na ten sam ekran nie wyświetla go ponownie.
 */
let sukcesPoZapisie = null;

function pobierzSukces() {
  const komunikat = sukcesPoZapisie;
  sukcesPoZapisie = null;
  return komunikat;
}

/** Czyści ekran E4 — przy wejściu na inną pozycję i przy wylogowaniu (N6). */
export function zapomnijStanE4() {
  stanE4.klucz = null;
  stanE4.utwor = null;
  stanE4.wersje = [];
  stanE4.tryb = null;
  stanE4.szukanie = false;
  stanE4.szukano = false;
  stanE4.blad = null;
  stanE4.wybrana = null;
  stanE4.zapisywanie = false;
  stanE4.bladZapisu = null;
  stanE4.doUsuniecia = null;
  clearTimeout(stanE4.reczne?.zegar);
  stanE4.reczne = nowySzukanieReczne();
}

/**
 * Zamienia błąd na to, co widzi użytkownik.
 *
 * Wygaśnięcie sesji, którego nie dało się naprawić odnowieniem tokenu, kończy
 * się dialogiem „Sesja wygasła” nad bieżącym ekranem (F01-KA5, D1), a nie
 * wyrzuceniem na E0 — dzięki temu użytkownik nie traci tego, co robił.
 */
export function opiszBlad(powod) {
  if (powod instanceof BladSesji) return { sesjaWygasla: true, komunikat: null };
  if (powod instanceof BladSpotify) return { sesjaWygasla: false, komunikat: powod.message };
  return { sesjaWygasla: false, komunikat: 'Nie udało się wczytać playlist.' };
}

/**
 * Adres E2 (`#playlista/<id>`), na którym ruszył odsłuch, albo `null`, gdy
 * odsłuch ruszył na E4 albo nic nie gra. Odsłuch na E2 dopisany 28.11.2026
 * na prośbę właściciela — działa tak samo jak na E4 (karta F07).
 */
let adresOdsluchuE2 = null;

/** Wybiera widok na podstawie adresu z „#”. */
export async function narysuj(element, adres = '#logowanie') {
  const trasa = adres.split('/')[0] || '#logowanie';

  // Każde wyjście z E4 zatrzymuje odsłuch — „Zapisz” (wraca na E2/E3),
  // „Anuluj” i ścieżka nawigacji chodzą tą samą drogą, przez zmianę adresu
  // (karta F07 punkt 5, F07-KA4). Pasek odtwarzacza znika razem z E4.
  // Tak samo z E2: odsłuch utworu z playlisty gra, dopóki użytkownik jest na
  // tej playliście; „Zamień” (wejście na E4) i każde inne wyjście go zatrzymuje.
  const zostawOdsluch = (trasa === '#zamiennik' && adresOdsluchuE2 === null)
    || (trasa === '#playlista' && adresOdsluchuE2 !== null && adres === adresOdsluchuE2);
  if (!zostawOdsluch) {
    await zatrzymajOdsluch();
    adresOdsluchuE2 = null;
  }

  if (!czyZalogowany()) {
    element.innerHTML = widokE0({
      blad: stanLogowaniaNaEkranie.blad,
      ponownie: stanLogowaniaNaEkranie.ponownie,
      atrapa: trybAtrapy(),
      kontoAtrapy,
    });
    return;
  }

  if (trasa === '#playlisty') {
    await pokazPlaylisty(element);
    return;
  }

  // E2, E3 i E4 czytają to, co wczytało E1. Po wejściu prosto z adresu
  // (zakładka, odświeżenie strony) stanu jeszcze nie ma — wtedy wczytujemy
  // wszystko tak samo jak na E1, z postępem na ekranie (karta F03).
  if (trasa === '#playlista' || trasa === '#niedostepne' || trasa === '#zamiennik') {
    await upewnijSieZeWczytane(element);
    // Wczytywanie mogło skończyć sesję — konto spoza listy dostępu (F08-KA3).
    // E0 jest już narysowany, więc nie rysujemy na nim pustego E2/E3/E4.
    if (!czyZalogowany()) return;
    const czesci = adres.split('/');

    if (trasa === '#playlista') {
      rysujE2(element, adres, { sukces: pobierzSukces() });
      return;
    }

    if (trasa === '#niedostepne') {
      element.innerHTML = widokE3({
        playlisty: stanE1.playlisty,
        konto: kontoWSesji(),
        sukces: pobierzSukces(),
      });
      return;
    }

    await pokazZamiennik(element, czesci);
    return;
  }

  // Zalogowany, ale adres nie wskazuje żadnego ekranu — idziemy na playlisty.
  await pokazPlaylisty(element);
}

/** Rysuje E2 dla adresu `#playlista/<id>` razem ze stanem odsłuchu. */
function rysujE2(element, adres, { sukces = null } = {}) {
  element.innerHTML = widokE2({
    playlista: znajdzPlayliste(String(adres ?? '').split('/')[1]),
    konto: kontoWSesji(),
    sukces,
    odsluch: stanOdsluchu(),
    uprawnieniaOdsluchu: czyMaUprawnieniaOdsluchu(),
  });
}

/**
 * Odrysowuje ekran, na którym trwa odsłuch: E2, gdy jesteśmy na playliście,
 * w każdym innym przypadku E4 (tak jak przed dopisaniem odsłuchu na E2).
 */
function rysujEkranOdsluchu(element) {
  const trasa = biezacaTrasa();
  if (trasa.startsWith('#playlista')) rysujE2(element, trasa);
  else rysujE4(element, ekranZTrasy(trasa));
}

/** Długość utworu do paska, zanim odtwarzacz poda własną: z E4 albo z E2. */
function dlugoscUtworu(adres) {
  const wersja = wszystkieDoWyboru().find((w) => w.adres === adres);
  if (wersja) return wersja.czasMs ?? 0;
  const trasa = biezacaTrasa();
  if (!trasa.startsWith('#playlista')) return 0;
  const playlista = znajdzPlayliste(trasa.split('/')[1]);
  const pozycja = (playlista?.pozycje ?? []).find((p) => p.utwor?.adres === adres);
  return pozycja?.utwor?.czasMs ?? 0;
}

/** Playlista ze stanu E1 po identyfikatorze z adresu; `null`, gdy jej nie ma. */
export function znajdzPlayliste(id) {
  if (!id) return null;
  return stanE1.playlisty.find((p) => p.id === id) ?? null;
}

/**
 * Dla ekranów, które tylko czytają dane z E1: wczytuje je, jeśli ich nie ma.
 * Gdy wczytywanie już trwa, nie startuje drugiego (tak samo jak „Odśwież”).
 */
async function upewnijSieZeWczytane(element) {
  if (stanE1.playlisty.length > 0) return;
  if (czyTrwaWczytywanie()) return;
  await pokazPlaylisty(element);
}

/**
 * Przejście na inny ekran z wpisem w historii przeglądarki — dzięki temu
 * „wstecz” wraca na poprzedni ekran (W2). Ekran rysuje `hashchange`.
 * `ustawTrase` z `replaceState` zostaje tam, gdzie wpisu w historii być nie
 * powinno: po logowaniu (F01-KA3).
 */
async function idzDo(element, trasa) {
  if (typeof window === 'undefined' || window.location.hash === trasa) {
    await narysuj(element, trasa);
    return;
  }
  window.location.hash = trasa;
}

/** Rysuje E1 ze stanu, który trzyma `stanE1`. */
function rysujE1(element) {
  element.innerHTML = widokE1({
    playlisty: stanE1.playlisty,
    konto: kontoWSesji(),
    licznik: stanE1.licznik,
    wczytywanie: stanE1.wczytywanie,
    blad: stanE1.blad,
    tylkoZNiedostepnymi: stanE1.tylkoZNiedostepnymi,
  });
}

/**
 * E1: wczytuje wszystko i rysuje ekran w trakcie — najpierw postęp i skeletony,
 * potem kafelki i licznik (karta F02, punkty 1–2).
 *
 * Kliknięcie „Odśwież” w trakcie wczytywania nic nie robi: wczytywanie już
 * trwa, a drugie nie startuje (karta F02, przypadki brzegowe). Pilnują tego
 * dwa zabezpieczenia — to sprawdzenie i `wczytajWszystko`, które oddaje
 * wczytywanie już rozpoczęte.
 */
export async function pokazPlaylisty(element, { odczekaj } = {}) {
  if (czyTrwaWczytywanie()) return;

  stanE1.blad = null;
  stanE1.wczytywanie = { sprawdzone: 0, wszystkie: stanE1.playlisty.length };
  rysujE1(element);

  try {
    const wynik = await wczytajNaE1({
      naPostep: ({ sprawdzone, wszystkie, playlisty, licznik }) => {
        stanE1.wczytywanie = { sprawdzone, wszystkie };
        stanE1.playlisty = playlisty;
        stanE1.licznik = licznik;
        rysujE1(element);
      },
      ...(odczekaj ? { odczekaj } : {}),
    });

    stanE1.polubione = wynik.polubione;
    stanE1.playlisty = wynik.playlisty;
    stanE1.licznik = wynik.licznik;
    stanE1.blad = wynik.blad;
  } catch (powod) {
    if (powod instanceof BladKontaSpozaListy) {
      pokazBrakDostepuKonta(element);
      return;
    }
    const opis = opiszBlad(powod);
    if (opis.sesjaWygasla) {
      stanE1.wczytywanie = null;
      pokazSesjaWygasla(element);
      return;
    }
    stanE1.blad = { komunikat: opis.komunikat, ponowienie: true };
  }

  stanE1.wczytywanie = null;
  rysujE1(element);
}

/**
 * Konto spoza listy dostępu w panelu Spotify (karta F08, F08-KA3).
 *
 * Spotify wydało token, ale `GET /me` odpowiedziało 403. Z takim tokenem nic
 * się nie da zrobić, więc go usuwamy — jak przy „Wyloguj” (N6) — i wracamy
 * na E0 z komunikatem z karty, zamiast pokazywać błąd techniczny na E1.
 * Bez przycisku „Spróbuj ponownie”: dostęp nadaje właściciel w panelu Spotify,
 * ponowienie nic nie zmieni.
 */
function pokazBrakDostepuKonta(element) {
  wyloguj();
  zapomnijStanE1();
  zapomnijStanE4();
  sukcesPoZapisie = null;
  stanLogowaniaNaEkranie.blad = KOMUNIKATY_LOGOWANIA['brak-dostepu'];
  stanLogowaniaNaEkranie.ponownie = false;
  ustawTrase('#logowanie');
  element.innerHTML = widokE0({
    blad: stanLogowaniaNaEkranie.blad,
    ponownie: false,
    atrapa: trybAtrapy(),
    kontoAtrapy,
  });
}

/**
 * Spotify odmówiło odczytu Polubionych (karta F09, docs/plan.md D17).
 *
 * Spotify nadaje uprawnienia tylko przy logowaniu, więc sesja sprzed tej karty
 * nie ma `user-library-read` i nie da się go dobrać w trakcie — pomaga
 * wyłącznie wylogowanie i ponowne zalogowanie.
 */
export const KOMUNIKAT_BRAK_UPRAWNIEN_BIBLIOTEKI = 'Aby zobaczyć Polubione utwory, wyloguj się i zaloguj ponownie — '
  + 'potrzebne jest uprawnienie do biblioteki.';

/**
 * Wczytuje wszystko, co pokazuje E1: playlisty (karta F02) i Polubione utwory
 * (karta F09), złożone w jedną listę z Polubionymi na początku.
 *
 * Polubione idą po playlistach, bo potrzebują kraju konta do parametru `market`
 * (D3), a konto przyszło już z `GET /me` w środku `wczytajWszystko` — drugie
 * zapytanie o nie byłoby zbędne. Gdy wczytywanie playlist przerwał błąd, po
 * Polubione nie sięgamy: na ekranie i tak stoi komunikat z przyciskiem
 * „Spróbuj ponownie”, a kolejne zapytanie skończyłoby się tym samym.
 *
 * Funkcja jest wyeksportowana, bo tę samą drogę — razem ze składaniem listy
 * i liczeniem licznika — sprawdzają testy karty F09, bez przeglądarki.
 *
 * @returns {Promise<{playlisty, polubione, licznik, blad}>}
 */
export async function wczytajNaE1({ naPostep = null, odczekaj } = {}) {
  let polubione = null;

  const wynik = await wczytajWszystko({
    naPostep: naPostep
      ? ({ sprawdzone, wszystkie, playlisty }) => {
        const lista = zlozListe(polubione, playlisty);
        naPostep({ sprawdzone, wszystkie, playlisty: lista, licznik: licznikNiedostepnych(lista) });
      }
      : null,
    ...(odczekaj ? { odczekaj } : {}),
  });

  let blad = wynik.blad;
  if (!blad) {
    const wynikPolubionych = await wczytajPolubioneDoE1({ odczekaj });
    polubione = wynikPolubionych.polubione;
    if (wynikPolubionych.blad) blad = wynikPolubionych.blad;
  }

  const playlisty = zlozListe(polubione, wynik.playlisty);
  return { playlisty, polubione, licznik: licznikNiedostepnych(playlisty), blad };
}

/**
 * Wczytuje Polubione utwory na E1 (karta F09 punkt 1).
 *
 * Nieudany odczyt Polubionych nie psuje całego E1: playlisty zostają na
 * ekranie, a użytkownik widzi powód — tak samo jak przy playliście, której
 * Spotify nie dało odczytać (F02-KA4).
 */
async function wczytajPolubioneDoE1({ odczekaj } = {}) {
  try {
    const polubione = await wczytajPolubione({
      konto: kontoWSesji(),
      ...(odczekaj ? { odczekaj } : {}),
    });
    return { polubione, blad: null };
  } catch (powod) {
    if (powod instanceof BladSesji) throw powod;
    if (powod instanceof BladDostepu) {
      // Najczęstszy powód odmowy: sesja zalogowana przed tą kartą nie ma
      // uprawnień do biblioteki, a Spotify nadaje je tylko przy logowaniu
      // (D17). Ponowienie nic nie da — pomaga wyłącznie ponowne logowanie,
      // dlatego komunikat mówi o tym wprost i nie ma przy nim „Spróbuj ponownie”.
      return { polubione: null, blad: { komunikat: KOMUNIKAT_BRAK_UPRAWNIEN_BIBLIOTEKI, ponowienie: false } };
    }
    const opis = opiszBlad(powod);
    return { polubione: null, blad: { komunikat: opis.komunikat, ponowienie: true } };
  }
}

// ---------------------------------------------------------------------------
// E4 — wybór zamiennika (karta F05)
// ---------------------------------------------------------------------------

/**
 * Komunikat nieudanego wyszukiwania (karta F05, „Przypadki brzegowe i błędy”).
 *
 * „Za dużo zapytań”, wyczerpany przydział i brak połączenia mają własne teksty
 * ustalone w specyfikacji i w karcie F02 — używamy ich. Każdy inny błąd
 * dostaje tekst z karty F05. Treści odpowiedzi Spotify nie przepisujemy,
 * więc do komunikatu nie trafi nic z danych konta ani z utworu (N3).
 */
export function komunikatSzukania(powod) {
  if (powod instanceof BladLimitu) return powod.message;
  if (powod instanceof BladPrzydzialu) return powod.message;
  if (powod instanceof BladPolaczenia) return powod.message;
  return KOMUNIKAT_BLEDU_SZUKANIA;
}

/** Rysuje E4 ze stanu, który trzyma `stanE4`. */
function rysujE4(element, { playlista, numer, skad }) {
  element.innerHTML = widokE4({
    playlista,
    numer,
    skad,
    utwor: stanE4.utwor,
    wersje: stanE4.wersje,
    tryb: stanE4.tryb,
    szukanie: stanE4.szukanie,
    blad: stanE4.blad,
    wybrana: stanE4.wybrana,
    zapisywanie: stanE4.zapisywanie,
    bladZapisu: stanE4.bladZapisu,
    konto: kontoWSesji(),
    odsluch: stanOdsluchu(),
    uprawnieniaOdsluchu: czyMaUprawnieniaOdsluchu(),
    szukanieReczne: stanE4.reczne,
  });
}

/** Wersje i wyniki wyszukiwania ręcznego razem — z obu da się wybrać i odsłuchać. */
function wszystkieDoWyboru() {
  return [...stanE4.wersje, ...(stanE4.reczne?.wyniki ?? [])];
}

/**
 * Odrysowuje E4, oddając fokus polu wyszukiwarki, w którym użytkownik pisał
 * — pełne odrysowanie podmienia HTML i inaczej kursor by uciekł (prototyp v5).
 */
function rysujE4ZFokusem(element) {
  const aktywny = typeof document !== 'undefined' ? document.activeElement : null;
  const id = aktywny?.dataset?.pole?.startsWith('szukaj-') ? aktywny.id : null;
  let poczatek = null;
  let koniec = null;
  try {
    if (id) { poczatek = aktywny.selectionStart; koniec = aktywny.selectionEnd; }
  } catch { /* pole typu search bez zaznaczenia */ }
  rysujE4(element, ekranZTrasy(biezacaTrasa()));
  if (!id) return;
  const pole = element.querySelector?.(`#${id}`);
  if (!pole || pole.disabled) return;
  pole.focus?.({ preventScroll: true });
  try { if (poczatek !== null) pole.setSelectionRange(poczatek, koniec); } catch { /* jw. */ }
}

/**
 * Po nowych wynikach: wybór i odsłuch utworu, którego już nie ma na ekranie,
 * znikają (prototyp v5: `fixSel`) — „Zapisz” nie może zapisać czegoś, czego
 * użytkownik nie widzi.
 */
async function poprawWyborPoWynikach() {
  const klucze = new Set(wszystkieDoWyboru().map((w) => kluczWersji(w)));
  if (stanE4.wybrana && !klucze.has(stanE4.wybrana)) stanE4.wybrana = null;
  const gra = stanOdsluchu();
  if (gra.adresUtworu && !klucze.has(gra.adresUtworu)) await zatrzymajOdsluch();
}

/**
 * Użytkownik pisze w polu „Wykonawca” albo „Tytuł” (karta F10).
 *
 * Zapisujemy tekst bez odrysowania ekranu. Gdy w obu polach jest mniej niż
 * 2 znaki — czyścimy wyniki; w przeciwnym razie szukanie rusza samo po
 * `OPOZNIENIE_SZUKANIA_MS` od ostatniego znaku.
 */
export async function wpiszWSzukanie(element, pole, wartosc) {
  const reczne = stanE4.reczne;
  if (stanE4.zapisywanie) return;
  if (pole === 'szukaj-wykonawca') reczne.wykonawca = String(wartosc ?? '');
  else if (pole === 'szukaj-tytul') reczne.tytul = String(wartosc ?? '');
  else return;

  clearTimeout(reczne.zegar);
  reczne.zegar = null;

  if (!czyGotoweDoSzukania(reczne)) {
    reczne.numer += 1;
    reczne.zapytanie = '';
    const bylyWyniki = reczne.stan !== 'bezczynne';
    reczne.stan = 'bezczynne';
    reczne.wyniki = [];
    reczne.przyblizone = false;
    reczne.blad = null;
    if (bylyWyniki) {
      await poprawWyborPoWynikach();
      rysujE4ZFokusem(element);
    }
    return;
  }

  reczne.zegar = setTimeout(() => { szukajRecznie(element); }, OPOZNIENIE_SZUKANIA_MS);
}

/**
 * Wyszukiwanie dowolnego utworu (karta F10). Wołane po opóźnieniu, Enterem
 * albo „Spróbuj ponownie” (`wymus`). Nic nie zapisuje.
 */
export async function szukajRecznie(element, { wymus = false } = {}) {
  const reczne = stanE4.reczne;
  clearTimeout(reczne.zegar);
  reczne.zegar = null;
  if (stanE4.zapisywanie || !stanE4.utwor || !czyGotoweDoSzukania(reczne)) return;

  const wykonawca = reczne.wykonawca.trim();
  const tytul = reczne.tytul.trim();
  const zapytanie = `${wykonawca}\n${tytul}`;
  if (!wymus && zapytanie === reczne.zapytanie && reczne.stan !== 'blad') return;

  const klucz = stanE4.klucz;
  reczne.zapytanie = zapytanie;
  reczne.numer += 1;
  const numer = reczne.numer;
  reczne.stan = 'szuka';
  reczne.blad = null;
  rysujE4ZFokusem(element);

  try {
    const { wyniki, przyblizone } = await szukajDowolnych({
      wykonawca,
      tytul,
      pomin: stanE4.utwor,
      // Wersje z listy wyżej już widać — nie powtarzamy ich w wynikach.
      bezTych: stanE4.wersje,
      konto: kontoWSesji(),
    });
    // Użytkownik zdążył wyjść z E4 albo wpisać coś nowego — ten wynik jest stary.
    if (stanE4.klucz !== klucz || reczne !== stanE4.reczne || numer !== reczne.numer) return;
    reczne.wyniki = wyniki;
    reczne.przyblizone = przyblizone;
    reczne.stan = 'gotowe';
  } catch (powod) {
    if (stanE4.klucz !== klucz || reczne !== stanE4.reczne || numer !== reczne.numer) return;
    if (powod instanceof BladSesji) {
      pokazSesjaWygasla(element);
      return;
    }
    reczne.wyniki = [];
    reczne.stan = 'blad';
    reczne.blad = { komunikat: komunikatSzukaniaUtworow(powod) };
  }

  await poprawWyborPoWynikach();
  rysujE4ZFokusem(element);
}

/** Komunikat błędu wyszukiwania ręcznego — jak przy wersjach, z własnym tekstem domyślnym. */
function komunikatSzukaniaUtworow(powod) {
  const tekst = komunikatSzukania(powod);
  return tekst === KOMUNIKAT_BLEDU_SZUKANIA ? KOMUNIKAT_BLEDU_SZUKANIA_UTWOROW : tekst;
}

/**
 * E4: pokazuje pozycję, którą zamieniamy, i szuka dostępnych wersji
 * (karta F05, punkty 1–2).
 *
 * Wyszukiwanie startuje raz na pozycję. Wejście na E4 drugi raz tą samą trasą
 * („wstecz”, odrysowanie po zmianie adresu) rysuje to, co już jest — Spotify
 * nie dostaje kolejnych zapytań (R4).
 */
async function pokazZamiennik(element, czesci) {
  const idPlaylisty = czesci[1] ?? null;
  const surowyNumer = Number(czesci[2]);
  const numer = Number.isFinite(surowyNumer) ? surowyNumer : null;
  const skad = czesci[3] === 'e3' ? 'e3' : 'e2';
  const playlista = znajdzPlayliste(idPlaylisty);
  const ekran = { playlista, numer, skad };

  const klucz = `${idPlaylisty}/${numer}`;
  if (stanE4.klucz !== klucz) {
    // Inna pozycja to inny ekran z punktu widzenia użytkownika, więc odsłuch
    // poprzedniej wersji milknie (karta F07 punkt 5). Pasek zostaje: zaraz
    // będzie czym grać wersje nowej pozycji.
    zapomnijStanE4();
    await zatrzymajOdsluch();
    stanE4.klucz = klucz;
    stanE4.utwor = pozycjaPlaylisty(playlista, numer)?.utwor ?? null;
  }

  // Brak pozycji: wejście adresem na numer, którego na playliście nie ma.
  // Widok pokazuje komunikat i „Wróć”; nie ma czego szukać.
  if (!stanE4.utwor) {
    rysujE4(element, ekran);
    return;
  }

  if (stanE4.szukano || stanE4.szukanie) {
    rysujE4(element, ekran);
    return;
  }

  await szukajWersji(element, ekran);
}

/** Pozycja playlisty po numerze (numery liczymy od 1). */
export function pozycjaPlaylisty(playlista, numer) {
  if (!playlista || numer === null) return null;
  return (playlista.pozycje ?? []).find((p) => p.numer === numer) ?? null;
}

/**
 * Samo wyszukiwanie: pokazuje, że trwa, potem wersje albo komunikat błędu
 * z przyciskiem „Spróbuj ponownie”. Nic nie jest zapisywane (karta F05).
 */
async function szukajWersji(element, ekran) {
  stanE4.szukanie = true;
  stanE4.blad = null;
  rysujE4(element, ekran);

  try {
    const { wersje, tryb } = await szukajZamiennikow({
      utwor: stanE4.utwor,
      konto: kontoWSesji(),
    });
    stanE4.wersje = wersje;
    stanE4.tryb = tryb;
    stanE4.szukano = true;
  } catch (powod) {
    stanE4.szukanie = false;
    if (powod instanceof BladSesji) {
      pokazSesjaWygasla(element);
      return;
    }
    stanE4.wersje = [];
    stanE4.tryb = null;
    stanE4.blad = { komunikat: komunikatSzukania(powod) };
  }

  stanE4.szukanie = false;
  rysujE4(element, ekran);
}

/**
 * Zapisuje wybraną wersję w stanie ekranu i odrysowuje E4.
 *
 * Wybór zostaje w pamięci karty, nie w Spotify: zapis dochodzi w karcie F06
 * i tylko po kliknięciu „Zapisz” (N1).
 */
export function wybierzWersje(element, klucz) {
  if (!klucz) return;
  stanE4.wybrana = klucz;
  rysujE4(element, ekranZTrasy(biezacaTrasa()));
  // Po odrysowaniu pole radio jest nowe — zaznaczenie wraca z `checked`,
  // ale fokus trzeba przenieść z powrotem, żeby klawiatura nie uciekła
  // na początek strony.
  element.querySelector?.(`[data-akcja="wybierz-wersje"][data-wersja="${klucz}"]`)?.focus();
}

/**
 * Bieżący adres z „#”.
 *
 * `window` sprawdzamy przez `typeof`, bo dla NIEZADEKLAROWANEJ nazwy samo
 * `window?.location` rzuca `ReferenceError` — optional chaining tego nie
 * ratuje. W testach `window` nie istnieje, a te funkcje mają tam działać.
 */
function biezacaTrasa() {
  if (typeof window === 'undefined') return '';
  return window.location?.hash || '';
}

/** Rozbiera adres `#zamiennik/<id>/<numer>/<skad>` na dane dla widoku E4. */
function ekranZTrasy(trasa) {
  const czesci = String(trasa ?? '').split('/');
  const surowyNumer = Number(czesci[2]);
  return {
    playlista: znajdzPlayliste(czesci[1]),
    numer: Number.isFinite(surowyNumer) ? surowyNumer : null,
    skad: czesci[3] === 'e3' ? 'e3' : 'e2',
  };
}

// ---------------------------------------------------------------------------
// E4 — odsłuch wersji (karta F07)
// ---------------------------------------------------------------------------

/**
 * ▶ przy wersji: odtwarza ją we wbudowanym odtwarzaczu Spotify (karta F07,
 * punkty 2–3).
 *
 * Jednocześnie gra jedna wersja — ramka jest jedna, więc ▶ przy innej wersji
 * zabiera poprzednią samo. Przy szybkich kliknięciach wygrywa ostatnie:
 * moduł odtwarzacza ustawia stan przed wysłaniem polecenia, a ekran rysujemy
 * z tego stanu (karta F07, „Przypadki brzegowe”).
 *
 * Wybór wersji zostaje nietknięty: odsłuch niczego nie wybiera i niczego nie
 * zapisuje (karta F07 punkt 4, N1).
 */
export async function odsluchajWersje(element, adresWersji) {
  if (!adresWersji) return;

  // Bez Premium albo bez uprawnień przyciski są nieaktywne (A14, F07-KA3);
  // to zabezpieczenie na wypadek wywołania z klawiatury albo z adresu.
  if (!czyOdsluchMozliwy(kontoWSesji()) || !czyMaUprawnieniaOdsluchu()) return;

  // Na E2 zapamiętujemy playlistę: odsłuch gra, dopóki na niej jesteśmy.
  const trasa = biezacaTrasa();
  adresOdsluchuE2 = trasa.startsWith('#playlista') ? trasa : null;

  try {
    await odtworzWersje(adresWersji, {
      konto: kontoWSesji(),
      uprawnienia: true,
      dlugoscMs: dlugoscUtworu(adresWersji),
    });
  } catch {
    // Komunikat dla wiersza trzyma moduł odtwarzacza (F07-KA5). Aplikacja nie
    // ponawia sama, a reszta E4 działa dalej.
  }

  rysujEkranOdsluchu(element);
}

/**
 * Sterowanie z paska odtwarzacza (prototyp v5): pauza i wznowienie, ⟲10,
 * 10⟳ i ■. Po każdym poleceniu odrysowujemy E4 z nowego stanu.
 */
export async function sterujOdsluchem(element, polecenie, wartosc = null) {
  try {
    if (polecenie === 'przelacz-pauze') await przelaczPauze();
    else if (polecenie === 'przewin-wstecz') await przewinO(-SKOK_PRZEWIJANIA_MS);
    else if (polecenie === 'przewin-naprzod') await przewinO(SKOK_PRZEWIJANIA_MS);
    else if (polecenie === 'przewin-do') await przewinDo(Number(wartosc) * 1000);
    else if (polecenie === 'zamknij-odtwarzacz') await zatrzymajOdsluch();
  } catch {
    // Błąd odtwarzacza ląduje w stanie wiersza (F07-KA5).
  }
  rysujEkranOdsluchu(element);
}

/**
 * Odświeża sam pasek: suwak i czasy, bez przerysowania ekranu.
 *
 * Wołane co pół sekundy, gdy gra, i w trakcie przeciągania suwaka. Pełne
 * odrysowanie zgubiłoby przeciągany suwak i fokus z klawiatury.
 */
export function odswiezPasek(element, stan = stanOdsluchu()) {
  const suwak = element.querySelector?.('#odtwarzacz-suwak');
  if (!suwak) return;
  const dlugosc = Math.max(1, Math.round((stan.dlugoscMs || 0) / 1000));
  const pozycja = Math.min(dlugosc, Math.floor((stan.pozycjaMs || 0) / 1000));
  suwak.max = String(dlugosc);
  if (!stan.przewijanie) suwak.value = String(pozycja);
  suwak.style?.setProperty?.('--pct', `${(100 * pozycja) / dlugosc}%`);
  suwak.setAttribute?.('aria-valuetext', `${formatCzasu(pozycja * 1000)} z ${formatCzasu(dlugosc * 1000)}`);
  const biezacy = element.querySelector?.('#odtwarzacz-pozycja');
  if (biezacy) biezacy.textContent = formatCzasu(pozycja * 1000);
  const calosc = element.querySelector?.('#odtwarzacz-dlugosc');
  if (calosc) calosc.textContent = formatCzasu(dlugosc * 1000);
}

// ---------------------------------------------------------------------------
// E4 — zapis zamiany (karta F06)
// ---------------------------------------------------------------------------

/**
 * Komunikat nieudanego zapisu (karta F06, F06-KA3 i „Przypadki brzegowe”).
 *
 * Nieudane usunięcie po udanym dodaniu ma własny tekst (F06-KA11): playlista
 * jest wtedy zmieniona, więc komunikat z F06-KA3 byłby nieprawdą.
 *
 * „Za dużo zapytań” i wyczerpany przydział karta każe traktować jak błąd
 * zapisu, bez automatycznego ponowienia (A4) — dlatego oba wpadają do reguły
 * domyślnej, a nie pokazują własnych tekstów z karty F02. Brak połączenia ma
 * komunikat ustalony w specyfikacji, sekcja 9. Treści odpowiedzi Spotify nie
 * przepisujemy, więc do komunikatu nie trafia nic z konta ani z utworu (N3).
 */
export function komunikatZapisu(powod) {
  if (powod instanceof BladNiedokonczonejZamiany) {
    return {
      komunikat: komunikatNiedokonczonejZamiany(powod.numery),
      wariant: 'blad',
      // Przycisk „Spróbuj ponownie” należy do komunikatu o braku połączenia
      // bezwarunkowo (sekcja 9) — także wtedy, gdy zamiana zatrzymała się
      // już po dodaniu nowej wersji (znalezisko Z14).
      ponowienie: powod.przyczyna instanceof BladPolaczenia,
    };
  }
  if (powod instanceof BladZablokowanegoZapisu) return { komunikat: powod.message, wariant: 'blad' };
  if (powod instanceof BladPolaczenia) {
    // Sekcja 9 specyfikacji: ten komunikat ma przycisk „Spróbuj ponownie”.
    return { komunikat: powod.message, wariant: 'blad', ponowienie: true };
  }
  return { komunikat: KOMUNIKAT_BLEDU_ZAPISU, wariant: 'blad' };
}

/**
 * Wczytuje playlistę ponownie po tym, jak zmieniła się w Spotify od wczytania
 * (A5, F06-KA4). Nic nie zapisuje — to tylko odświeżenie tego, co widzimy.
 */
async function wczytajPlaylisteOdNowa(playlista) {
  if (!playlista?.id) return;
  try {
    if (czyPolubione(playlista)) {
      // Polubione nie mają `snapshot_id`, więc nie ma czego odświeżać poza samą
      // listą. Wczytujemy ją ponownie i podmieniamy w miejscu, żeby ekrany
      // trzymające ten obiekt (E2, E4) zobaczyły nowy stan (D16).
      const swieze = await wczytajPolubione({ konto: kontoWSesji() });
      playlista.pozycje = swieze.pozycje;
      playlista.liczbaUtworow = swieze.liczbaUtworow;
    } else {
      playlista.pozycje = await wczytajPozycje(playlista.id, { konto: kontoWSesji() });
      playlista.wersja = await wersjaPlaylisty(playlista.id);
    }
    odswiezLicznik();
  } catch {
    // Nie udało się odświeżyć — zostaje to, co mamy, i komunikat z F06-KA4.
    // Zapisu i tak nie było, więc playlista w Spotify jest bez zmian.
  }
}

/**
 * „Zapisz” na E4: zamiana niedostępnego utworu na wybraną wersję
 * (karta F06, punkty 1–4).
 *
 * Dwa szybkie kliknięcia dają jedną zamianę (F06-KA5). Pilnują tego dwa
 * zabezpieczenia: to sprawdzenie `stanE4.zapisywanie` (ustawiane przed
 * pierwszym `await`, więc drugie kliknięcie odpada od razu) i `zapiszZamiane`,
 * które w trakcie zapisu oddaje zapis już rozpoczęty. Przycisk w tym czasie
 * pokazuje „Zapisywanie…” i jest nieaktywny.
 *
 * Po potwierdzeniu przez Spotify (A4) nanosimy wynik na wczytane dane, więc
 * licznik maleje dokładnie o liczbę zamienionych pozycji (N4) i wiersz znika
 * z E3 — bez wczytywania wszystkiego od nowa.
 */
export async function zapiszWybranaWersje(element, trasa) {
  const czesci = String(trasa ?? '').split('/');
  const playlista = znajdzPlayliste(czesci[1]);
  const surowyNumer = Number(czesci[2]);
  const numer = Number.isFinite(surowyNumer) ? surowyNumer : null;
  const skad = czesci[3] === 'e3' ? 'e3' : 'e2';
  const ekran = { playlista, numer, skad };

  if (stanE4.zapisywanie) return;
  // Bez wyboru nie ma czego zapisywać — „Zapisz” jest wtedy nieaktywny (A1).
  if (!stanE4.wybrana || !stanE4.utwor) return;

  // Wybrany może być i wersją, i wynikiem wyszukiwania ręcznego (karta F10).
  const nowyUtwor = wszystkieDoWyboru().find((w) => kluczWersji(w) === stanE4.wybrana) ?? null;

  // Polubione to druga droga zapisu: inne punkty API i inna kolejność, bo
  // niedostępny utwór wolno usunąć dopiero po potwierdzeniu dodania wersji
  // (N2a, A18, D16). Karta F09.
  if (czyPolubione(playlista)) {
    await zapiszWPolubionych(element, ekran, nowyUtwor);
    return;
  }

  stanE4.zapisywanie = true;
  stanE4.bladZapisu = null;
  rysujE4(element, ekran);

  try {
    const wynik = await zapiszZamiane({
      playlista,
      utwor: stanE4.utwor,
      adresWybranej: stanE4.wybrana,
    });

    nanieszZamiane({
      playlista,
      numery: wynik.numery,
      nowyUtwor,
      wersjaPlaylisty: wynik.wersjaPlaylisty,
    });
    stanE1.licznik = licznikNiedostepnych(stanE1.playlisty);

    // Kolejność ma znaczenie: komunikat ustawiamy PO wyczyszczeniu stanu E4,
    // bo `zapomnijStanE4` o toaście nie wie i nic mu nie robi, ale czytelniej
    // widać, że na ekran źródłowy wracamy już z gotowym komunikatem.
    zapomnijStanE4();
    sukcesPoZapisie = KOMUNIKAT_ZAPISANO;
    await idzDo(element, adresEkranuZrodlowego({ playlista, skad }));
    return;
  } catch (powod) {
    stanE4.zapisywanie = false;

    if (powod instanceof BladSesji) {
      // Sesja wygasła w trakcie zapisu: wybór zostaje, ale nic nie wysyłamy
      // ponownie bez kolejnego „Zapisz” (karta F06, przypadki brzegowe).
      pokazSesjaWygasla(element);
      return;
    }

    if (powod instanceof BladZmienionejPlaylisty) {
      await wczytajPlaylisteOdNowa(playlista);
      stanE4.bladZapisu = { komunikat: KOMUNIKAT_PLAYLISTA_ZMIENIONA, wariant: 'ostrzezenie' };
    } else {
      stanE4.bladZapisu = komunikatZapisu(powod);
    }

    rysujE4(element, ekran);
  }
}

// ---------------------------------------------------------------------------
// E4 — zapis zamiany w Polubionych utworach (karta F09)
// ---------------------------------------------------------------------------

/**
 * „Zapisz” na E4 dla Polubionych utworów (karta F09 punkt 5; A17, A18, A19,
 * N2a, D16).
 *
 * Różnice wobec zapisu na playliście, wszystkie wymuszone przez Spotify:
 * - wybrana wersja ląduje na GÓRZE listy, nie na numerze niedostępnego utworu
 *   — daty polubienia nie da się ustawić (A17, wyjątek od N2);
 * - niedostępny utwór wolno usunąć DOPIERO po potwierdzeniu dodania (N2a);
 * - gdy usunięcie zawiedzie, w Polubionych stoją oba utwory: komunikat z A18,
 *   a ponowienie usuwa tylko niedostępny — nie dodaje wersji drugi raz;
 * - gdy wybrana wersja już tam była, aplikacja tylko usuwa niedostępną
 *   i mówi o tym komunikatem z A19.
 *
 * Dwa szybkie kliknięcia dają jedną zamianę: pilnuje tego `stanE4.zapisywanie`
 * (ustawiane przed pierwszym `await`) i `zapiszZamianeWPolubionych`, które
 * w trakcie oddaje zapis już rozpoczęty — tak samo jak przy F06-KA5.
 */
async function zapiszWPolubionych(element, ekran, nowyUtwor) {
  const polubione = ekran.playlista;
  const utwor = stanE4.utwor;

  stanE4.zapisywanie = true;
  stanE4.bladZapisu = null;
  rysujE4(element, ekran);

  try {
    const wynik = await zapiszZamianeWPolubionych({
      utwor,
      adresWybranej: stanE4.wybrana,
    });

    nanieszZamianeWPolubionych({
      polubione, utwor, nowyUtwor, juzBylo: wynik.juzBylo,
    });
    odswiezLicznik();

    // Przypadek A19 ma własny komunikat: aplikacja nic nie dodała, tylko
    // usunęła niedostępną wersję, więc „Utwór został zastąpiony” byłoby
    // nieprawdą (F09-KA5).
    const komunikat = wynik.juzBylo ? KOMUNIKAT_WERSJA_JUZ_POLUBIONA : KOMUNIKAT_ZAPISANO;

    zapomnijStanE4();
    sukcesPoZapisie = komunikat;
    await idzDo(element, adresEkranuZrodlowego({ playlista: polubione, skad: ekran.skad }));
    return;
  } catch (powod) {
    stanE4.zapisywanie = false;

    if (powod instanceof BladSesji) {
      pokazSesjaWygasla(element);
      return;
    }

    if (powod instanceof BladNieusunietegoUtworu) {
      // Nowa wersja JEST już w Polubionych — nanosimy to na dane, żeby ekrany
      // pokazywały prawdę. Niedostępny utwór został, więc licznik się nie
      // zmienia: spadnie dopiero po udanym usunięciu (N2a, F09-KA4).
      nanieszDodanieWersji({ polubione, nowyUtwor });
      odswiezLicznik();
      stanE4.doUsuniecia = powod.adresDoUsuniecia;
      stanE4.bladZapisu = {
        komunikat: KOMUNIKAT_NIEUSUNIETY_UTWOR,
        wariant: 'blad',
        akcja: 'usun-niedostepny',
        etykieta: ETYKIETA_USUN_NIEDOSTEPNY,
      };
    } else if (powod instanceof BladZmienionejPlaylisty) {
      // Niedostępnego utworu nie ma już w Polubionych — ktoś usunął go
      // w Spotify w międzyczasie. Nic nie dodaliśmy; wczytujemy listę od nowa
      // i pokazujemy komunikat z F06-KA4 (odpowiednik A5, D16).
      await wczytajPlaylisteOdNowa(polubione);
      stanE4.bladZapisu = { komunikat: KOMUNIKAT_PLAYLISTA_ZMIENIONA, wariant: 'ostrzezenie' };
    } else {
      stanE4.bladZapisu = komunikatZapisu(powod);
    }

    rysujE4(element, ekran);
  }
}

/**
 * „Usuń starą wersję” przy komunikacie z A18 — drugi krok zamiany, powtórzony
 * osobno (F09-KA4).
 *
 * Usuwa TYLKO niedostępny utwór. Dodania nie powtarzamy: wybrana wersja stoi
 * już w Polubionych, a drugie `PUT` nic by nie zmieniło albo — gdyby Spotify
 * zachowało się inaczej, niż zakłada plan — zrobiłoby duplikat (docs/plan.md,
 * uwaga Z7 o idempotentności `/me/library`).
 */
async function usunStaraWersjeZPolubionych(element, trasa) {
  const ekran = ekranZTrasy(trasa);
  const polubione = ekran.playlista;
  const utwor = stanE4.utwor;
  const adres = stanE4.doUsuniecia;

  if (stanE4.zapisywanie || !adres) return;

  stanE4.zapisywanie = true;
  stanE4.bladZapisu = null;
  rysujE4(element, ekran);

  try {
    await usunNiedostepnyPoNieudanymUsunieciu(adres);

    nanieszUsuniecieNiedostepnego({ polubione, utwor });
    odswiezLicznik();

    zapomnijStanE4();
    sukcesPoZapisie = KOMUNIKAT_ZAPISANO;
    await idzDo(element, adresEkranuZrodlowego({ playlista: polubione, skad: ekran.skad }));
    return;
  } catch (powod) {
    stanE4.zapisywanie = false;

    if (powod instanceof BladSesji) {
      pokazSesjaWygasla(element);
      return;
    }

    // Nie udało się ponownie — komunikat z A18 zostaje razem z przyciskiem,
    // bo stan w Spotify się nie zmienił: nadal stoją tam oba utwory.
    stanE4.bladZapisu = {
      komunikat: KOMUNIKAT_NIEUSUNIETY_UTWOR,
      wariant: 'blad',
      akcja: 'usun-niedostepny',
      etykieta: ETYKIETA_USUN_NIEDOSTEPNY,
    };
    rysujE4(element, ekran);
  }
}

/** Ponowienie po błędzie wyszukiwania — „Spróbuj ponownie” na E4. */
async function ponowSzukanie(element, trasa) {
  const czesci = trasa.split('/');
  stanE4.szukano = false;
  stanE4.blad = null;
  await pokazZamiennik(element, czesci);
}

/**
 * Ustawia adres ekranu bez przeładowania i bez zdarzenia `hashchange`.
 * Dzięki temu po logowaniu ekran rysuje się raz, a przycisk „wstecz” nie
 * wraca na adres z kodem ze Spotify (F01-KA3).
 */
function ustawTrase(trasa) {
  if (typeof window === 'undefined') return;
  if (window.location.hash === trasa) return;
  if (window.history?.replaceState) {
    window.history.replaceState({}, '', `${window.location.pathname}${window.location.search}${trasa}`);
    return;
  }
  window.location.hash = trasa;
}

/** Dokłada dialog „Sesja wygasła” nad bieżącym ekranem, nie zamiast niego. */
function pokazSesjaWygasla(element) {
  if (element.querySelector?.('[data-dialog="sesja-wygasla"]')) return;
  if (!element.innerHTML.trim()) {
    element.innerHTML = widokE0({ atrapa: trybAtrapy(), kontoAtrapy });
  }
  element.insertAdjacentHTML('beforeend', dialogSesjaWygasla());
  element.querySelector?.('[data-akcja="zaloguj-ponownie"]')?.focus();
}

// ---------------------------------------------------------------------------
// Tryb atrapy
// ---------------------------------------------------------------------------

/** Podstawia atrapę Spotify. Wywoływane tylko w trybie atrapy. */
async function wlaczTrybAtrapy() {
  // Import dynamiczny: w zwykłym wydaniu atrapa nie wchodzi do głównej paczki.
  const { wlaczAtrape } = await import('./atrapa/fetch.js');
  atrapaUchwyt = wlaczAtrape({ uzytkownik: kontoAtrapy });

  // Odsłuch też idzie na atrapę: w trybie atrapy nie ładujemy cudzego skryptu
  // ani nie pokazujemy ramki (karta F07, „Ochrona danych”). O tym, czy ▶ jest
  // aktywne, decyduje i tak rodzaj konta z `GET /me` (A14).
  const { utworzAtrapeOdtwarzacza } = await import('./atrapa/odtwarzacz.js');
  if (!czySilnikPodstawiony()) ustawSilnikOdsluchu(silnikNaAtrapie(utworzAtrapeOdtwarzacza({ premium: true })));
  // Atrapa nie zna prawdziwego identyfikatora aplikacji ani sekretu —
  // to tylko wartość, żeby adres logowania dał się złożyć.
  ustawKonfiguracje({ idKlienta: 'atrapa-identyfikator', adresPowrotu: adresPowrotu() });
}

/**
 * Zamiast przejścia na stronę Spotify: atrapa wraca na własny adres z kodem.
 * Dalej działa ta sama ścieżka co na produkcji — odbiór kodu i wymiana na token.
 */
async function zalogujNaAtrapie(element) {
  if (atrapaUchwyt) atrapaUchwyt.uzytkownik = kontoAtrapy;
  const adres = await przygotujLogowanie();
  if (!adres) return;
  const powrot = new URL(adresPowrotu());
  powrot.searchParams.set('code', 'atrapa-kod');
  powrot.searchParams.set('state', stanLogowania() ?? '');
  await obsluzPowrot(element, powrot.toString());
}

// ---------------------------------------------------------------------------
// Przepływ logowania
// ---------------------------------------------------------------------------

async function obsluzPowrot(element, adresWejsciowy = undefined) {
  const { wynik } = await odbierzPowrot(adresWejsciowy);

  if (wynik === 'zalogowano') {
    stanLogowaniaNaEkranie.blad = null;
    stanLogowaniaNaEkranie.ponownie = false;
    ustawTrase('#playlisty');
    await narysuj(element, '#playlisty');
    return wynik;
  }

  if (wynik !== 'brak') {
    stanLogowaniaNaEkranie.blad = KOMUNIKATY_LOGOWANIA[wynik] ?? KOMUNIKATY_LOGOWANIA.blad;
    // Przycisk „Spróbuj ponownie” tylko przy braku połączenia (karta F01).
    stanLogowaniaNaEkranie.ponownie = wynik === 'brak-polaczenia';
    await narysuj(element, '#logowanie');
  }

  return wynik;
}

/**
 * Obsługa kliknięcia w element z `data-akcja`. Eksportowana dla testów, żeby
 * sprawdzały tę samą drogę co przeglądarka (karta F07: kliknięcie w wiersz
 * wybiera wersję, a ▶ niczego nie wybiera).
 */
export async function kliknieto(element, cel) {
  const akcja = cel?.dataset?.akcja;
  if (!akcja) return;

  if (akcja === 'zaloguj' || akcja === 'ponow' || akcja === 'zaloguj-ponownie') {
    stanLogowaniaNaEkranie.blad = null;
    stanLogowaniaNaEkranie.ponownie = false;
    if (akcja === 'zaloguj-ponownie') wyloguj();
    if (trybAtrapy()) await zalogujNaAtrapie(element);
    else await zalogujPrzezSpotify();
    return;
  }

  if (akcja === 'wyloguj') {
    wyloguj();
    stanLogowaniaNaEkranie.blad = null;
    stanLogowaniaNaEkranie.ponownie = false;
    // Po wylogowaniu nie zostaje nic z poprzedniego konta — także playlisty,
    // licznik, wybrana wersja na E4 i trwający odsłuch (N6, A10).
    zapomnijStanE1();
    zapomnijStanE4();
    // Odłączamy też urządzenie SDK: zostałoby z tokenem poprzedniego konta.
    await zatrzymajOdsluch({ rozlacz: true });
    sukcesPoZapisie = null;
    ustawTrase('#logowanie');
    await narysuj(element, '#logowanie');
    return;
  }

  if (akcja === 'niedostepne') {
    await idzDo(element, '#niedostepne');
    return;
  }

  // „Zamień” na E2 oraz kliknięcie albo Enter na wierszu E3 (karta F03 punkt 4).
  // `data-skad` niesie informację, z którego ekranu przyszedł użytkownik —
  // E4 buduje z niej ścieżkę nawigacji (F03-KA3, F03-KA6).
  if (akcja === 'zamien') {
    const { playlista, numer, skad } = cel.dataset;
    if (!playlista || !numer) return;
    await idzDo(element, `#zamiennik/${playlista}/${numer}/${skad === 'e3' ? 'e3' : 'e2'}`);
    return;
  }

  if (akcja === 'odsluchaj') {
    await odsluchajWersje(element, cel.dataset.wersja);
    return;
  }

  if (['przelacz-pauze', 'przewin-wstecz', 'przewin-naprzod', 'zamknij-odtwarzacz'].includes(akcja)) {
    await sterujOdsluchem(element, akcja);
    return;
  }

  // Kliknięcie w wiersz wersji wybiera ją (prototyp v5). Samo pole radio
  // obsługuje zdarzenie `change`, więc tu tylko kliknięcia obok niego.
  if (akcja === 'wybierz-wiersz') {
    if (stanE4.zapisywanie) return;
    wybierzWersje(element, cel.dataset.wersja);
    return;
  }

  // „Spróbuj ponownie” przy nieudanym wyszukiwaniu ręcznym (karta F10).
  if (akcja === 'szukaj-recznie-ponow') {
    await szukajRecznie(element, { wymus: true });
    return;
  }

  if (akcja === 'zapisz-zamiane') {
    await zapiszWybranaWersje(element, window.location.hash || '');
    return;
  }

  // Ponowienie drugiego kroku zamiany w Polubionych (A18, karta F09).
  if (akcja === 'usun-niedostepny') {
    await usunStaraWersjeZPolubionych(element, window.location.hash || '');
    return;
  }

  if (akcja === 'odswiez') {
    const trasa = window.location.hash || '#playlisty';
    const ekran = trasa.split('/')[0];
    // „Odśwież” na E1 wczytuje wszystko ponownie (A6). Na E4 ten sam przycisk
    // nosi napis „Spróbuj ponownie” i ponawia samo wyszukiwanie wersji
    // (karta F05, „Przypadki brzegowe i błędy”).
    if (ekran === '#playlisty') await pokazPlaylisty(element);
    else if (ekran === '#zamiennik') await ponowSzukanie(element, trasa);
    else await narysuj(element, trasa);
  }
}

/**
 * Zwykłe wydanie: odsłuch przez Web Playback SDK (karta F07, plan D36f).
 * Silnik powstaje przy pierwszym ▶. Polecenie „odtwórz na tym urządzeniu”
 * idzie przez warstwę zapytań, czyli z tym samym tokenem i odnawianiem.
 */
function podlaczOdtwarzaczSdk() {
  ustawFabrykeSilnika(() => silnikSdk({
    dajToken: tokenDlaOdtwarzacza,
    odtworzNaUrzadzeniu: (idUrzadzenia, adresUtworu) => zapytaj('/me/player/play', {
      metoda: 'PUT',
      parametry: { device_id: idUrzadzenia },
      cialo: { uris: [adresUtworu] },
    }),
  }));
}

export async function start() {
  const element = document.querySelector('#aplikacja');
  if (!element) return;

  if (trybAtrapy()) await wlaczTrybAtrapy();
  else podlaczOdtwarzaczSdk();

  przywrocSesje();

  // Zdarzenia odtwarzacza spoza kliknięć (dźwięk ruszył, koniec utworu,
  // pauza z innego urządzenia, błąd SDK) odrysowują E4 albo E2.
  ustawSluchaczaOdsluchu(() => {
    const trasa = window.location.hash || '';
    if (trasa.startsWith('#zamiennik') || trasa.startsWith('#playlista')) rysujEkranOdsluchu(element);
  });
  // Pozycja na pasku co pół sekundy (prototyp v5).
  setInterval(async () => {
    const stan = await odswiezPozycje();
    if (stan) odswiezPasek(element, stan);
  }, 500);

  // Suwak: przeciąganie tylko przesuwa podgląd czasu, przewinięcie po puszczeniu.
  element.addEventListener('input', (zdarzenie) => {
    // Pola „Wykonawca” i „Tytuł” na E4 (karta F10).
    const pole = zdarzenie.target?.dataset?.pole;
    if (pole === 'szukaj-wykonawca' || pole === 'szukaj-tytul') {
      wpiszWSzukanie(element, pole, zdarzenie.target.value);
      return;
    }
    if (zdarzenie.target?.dataset?.akcja !== 'przewin-suwakiem') return;
    odswiezPasek(element, zacznijPrzewijanie(Number(zdarzenie.target.value) * 1000));
  });

  // Enter w polu wyszukiwarki szuka od razu, bez czekania (prototyp v5).
  element.addEventListener('keydown', (zdarzenie) => {
    const pole = zdarzenie.target?.dataset?.pole;
    if (zdarzenie.key !== 'Enter' || (pole !== 'szukaj-wykonawca' && pole !== 'szukaj-tytul')) return;
    zdarzenie.preventDefault();
    szukajRecznie(element);
  });

  element.addEventListener('click', (zdarzenie) => {
    const cel = zdarzenie.target.closest('[data-akcja]');
    if (cel) kliknieto(element, cel);
  });

  element.addEventListener('change', (zdarzenie) => {
    if (zdarzenie.target?.dataset?.pole === 'konto-atrapy') {
      kontoAtrapy = zdarzenie.target.value;
      if (atrapaUchwyt) atrapaUchwyt.uzytkownik = kontoAtrapy;
      return;
    }
    // Wybór wersji na E4 (karta F05, punkt 4). Przeglądarka sama pilnuje
    // wyboru jednokrotnego i obsługi klawiatury — my tylko zapisujemy wybór
    // i odrysowujemy ekran, żeby „Zapisz” stał się aktywny.
    if (zdarzenie.target?.dataset?.akcja === 'wybierz-wersje') {
      wybierzWersje(element, zdarzenie.target.value);
      return;
    }
    // Przełącznik „Tylko playlisty z niedostępnymi utworami” na E1 (karta F02).
    if (zdarzenie.target?.dataset?.akcja === 'tylko-niedostepne') {
      ustawFiltrE1(element, zdarzenie.target.checked);
      return;
    }
    if (zdarzenie.target?.dataset?.akcja === 'przewin-suwakiem') {
      sterujOdsluchem(element, 'przewin-do', zdarzenie.target.value);
    }
  });

  const odswiez = () => { narysuj(element, window.location.hash); };
  window.addEventListener('hashchange', odswiez);

  // Powrót ze Spotify: kod jest w adresie strony. Gdy go nie ma, rysujemy ekran.
  const wynik = await obsluzPowrot(element);
  if (wynik === 'brak') {
    if (czyZalogowany() && !window.location.hash) ustawTrase('#playlisty');
    await narysuj(element, window.location.hash || '#logowanie');
  }
}

// W przeglądarce aplikacja startuje sama; w testach importujemy same funkcje.
if (typeof document !== 'undefined') {
  start();
}
