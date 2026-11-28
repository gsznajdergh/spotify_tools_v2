/**
 * E4 — wybór zamiennika (specyfikacja sekcja 5; karta F05).
 *
 * Co jest na ekranie:
 * - ścieżka nawigacji w dwóch wariantach, bo dwa są wejścia (F03-KA3, F03-KA6):
 *     z E2: „Playlisty › [nazwa playlisty] › Wybierz zamiennik”
 *     z E3: „Playlisty › Utwory niedostępne › Wybierz zamiennik”
 * - nagłówek „Zastępujesz: [tytuł] — [wykonawca] (playlista: [nazwa], pozycja [n])”;
 * - do 5 dostępnych wersji od najnowszego roku: tytuł, wykonawca, album, rok (A1, A13);
 * - ostrzeżenie, gdy wersje są innych wykonawców (karta F05 punkt 3, R5);
 * - wybór jednokrotny; nic nie jest zaznaczone domyślnie (A1);
 * - „Zapisz” nieaktywny bez wyboru, z podpowiedzią (karta F05 punkt 4);
 * - „Anuluj” (a przy braku wersji „Wróć”) wraca na ekran, z którego przyszedł
 *   użytkownik, bez zmian (karta F05 punkt 5, F05-KA5);
 * - atrybucja: logo Spotify w stopce (F05-KA6). Link „PLAY ON SPOTIFY” przy
 *   każdej wersji usunięty 28.11.2026 na polecenie właściciela (plan D37f).
 *
 * Wybór (prototyp v5, D38f): kliknięcie w wiersz wybiera wersję, wybrana ma
 * zieloną ramkę i napis „✓ Wybrano”, wybór innej przenosi ramkę. Pod spodem
 * zostają pola `radio` w `fieldset`, schowane wizualnie: przeglądarka daje
 * wtedy sama obsługę klawiatury (strzałki, spacja), wybór jednokrotny
 * i odczyt przez czytnik ekranu (karta F05 punkt 4).
 *
 * Karta F06 dokłada stany zapisu: „Zapisz” w trakcie zapisu pokazuje
 * „Zapisywanie…” i jest nieaktywny, a po nieudanym zapisie nad przyciskami
 * staje komunikat błędu i zaznaczona wersja zostaje zaznaczona (design.md,
 * sekcja 13 „Błąd zapisu”). Na playliście, której nie można edytować, „Zapisz”
 * nie pojawia się wcale (N5) — tak samo jak „Zamień” na E2.
 *
 * Sam zapis robi `src/spotify/zamiana.js`; widok tylko pokazuje jego stan.
 *
 * Karta F10 (prośba właściciela z 28.11.2026, wzór: prototyp_v5.html)
 * dokłada pod listą wersji sekcję „Wyszukaj inny utwór samodzielnie”: pola
 * „Wykonawca” i „Tytuł” w stylu wyszukiwarki z design.md sekcja 6 i do 5
 * wyników w wierszach takich samych jak wersje — z ▶, wyborem całym
 * wierszem i „Zapisz”. Wybór jest jeden dla obu list (wspólna nazwa pól
 * radio), więc „Zapisz” zapisuje to, co zaznaczone, skądkolwiek pochodzi.
 * Bez kliknięcia „Zapisz” nie dzieje się nic (N1).
 *
 * Karta F07 dokłada odsłuch jak w prototypie v5: ▶ na początku każdego
 * wiersza, „Odtwarzanie…” / „Wstrzymano” w kolumnie stanu i pasek
 * odtwarzacza na dole ekranu (tytuł i opis wersji, ⟲10, pauza, 10⟳, suwak
 * z czasem, ■). Bez Premium albo bez uprawnień do odtwarzania ▶ są
 * nieaktywne, a nad listą stoi informacja (A14). Stan daje
 * `src/spotify/odtwarzacz.js`. Odsłuch nie zmienia wyboru i nic nie zapisuje (N1).
 *
 * Karta F09 dokłada trzy rzeczy dla Polubionych utworów: informację z A17 nad
 * listą wersji (zapis przenosi wersję na górę listy, nie na numer starej),
 * komunikat z A18 z przyciskiem, który usuwa TYLKO niedostępny utwór, oraz
 * — po zapisie w przypadku A19 — komunikat na ekranie, z którego użytkownik
 * przyszedł (stoi w `sesja.js` razem z komunikatem o udanym zapisie).
 *
 * Widok zwraca HTML jako tekst i nie dotyka DOM — testy nie potrzebują
 * przeglądarki.
 */

import { TRYB_DOPASOWANIA } from '../spotify/szukanie.js';
import { DOPISEK_A16, naglowekKonta, stopka } from './sesja.js';
import { sciezka } from './sciezka.js';

export const TYTUL_E4 = 'Wybierz zamiennik';

/** Ostrzeżenie trybu awaryjnego (karta F05, punkt 3). */
export const KOMUNIKAT_INNI_WYKONAWCY = 'Nie znaleźliśmy innych wersji tego wykonawcy. '
  + 'Pokazujemy dostępne utwory o tym samym tytule innych wykonawców.';

/** Brak jakiejkolwiek wersji (F05-KA5). */
export const KOMUNIKAT_BRAK_WERSJI = 'Nie znaleźliśmy dostępnych wersji tego utworu.';

/** Podpowiedź przy nieaktywnym „Zapisz” (karta F05, punkt 4). */
export const PODPOWIEDZ_WYBORU = 'Wybierz jedną wersję, aby zapisać.';

/** Błąd wyszukiwania inny niż 429 (karta F05, „Przypadki brzegowe i błędy”). */
export const KOMUNIKAT_BLEDU_SZUKANIA = 'Nie udało się wyszukać wersji. Spróbuj ponownie.';

/** W trakcie wyszukiwania — żeby ekran nie był pusty (A6). */
export const KOMUNIKAT_SZUKAM = 'Szukamy dostępnych wersji…';

/** Gdy adres wskazuje pozycję, której nie ma wśród wczytanych danych. */
export const KOMUNIKAT_BRAK_POZYCJI = 'Nie znaleźliśmy tej pozycji na playliście.';

/** Napisy na przycisku zapisu — drugi w trakcie zapisu (karta F06, punkt 1). */
export const ETYKIETA_ZAPISZ = 'Zapisz';
export const ETYKIETA_ZAPISYWANIE = 'Zapisywanie…';

/** Nieudany zapis (F06-KA3). Playlista zostaje bez zmian, wybór zostaje. */
export const KOMUNIKAT_BLEDU_ZAPISU = 'Nie udało się zapisać zmiany. Playlista jest bez zmian. Spróbuj ponownie.';

/**
 * Dodanie przeszło, usunięcie nie — trzeci stan zapisu (F06-KA11).
 *
 * Numer pozycji wchodzi w treść, bo użytkownik ma gdzie zajrzeć w Spotify.
 * Przy powtórzonym utworze pozycji jest więcej niż jedna (DEC-20).
 */
export function komunikatNiedokonczonejZamiany(numery = []) {
  return 'Nowa wersja została dodana, ale nie udało się usunąć starej. '
    + `Na playliście stoją teraz obie — sprawdź ${opisPozycji(numery)} w Spotify i spróbuj ponownie.`;
}

/** „pozycję 12”, „pozycje 15 i 25” — tak samo jak dopisek o wystąpieniach na E3. */
function opisPozycji(numery = []) {
  const lista = [...numery].sort((a, b) => a - b);
  if (lista.length === 0) return 'tę pozycję';
  if (lista.length === 1) return `pozycję ${lista[0]}`;
  return `pozycje ${lista.slice(0, -1).join(', ')} i ${lista[lista.length - 1]}`;
}

/**
 * Informacja dla Polubionych utworów, pokazywana przed zapisem (A17, karta F09
 * punkt 4).
 *
 * Tekst jest bezwarunkowy: Faza A sprawdziła, że daty polubienia nie da się
 * ustawić — Spotify wpisuje `added_at` samo — więc nowa wersja zawsze ląduje na
 * górze listy (docs/plan.md 2.11, A17 rozstrzygnięte na NIE).
 */
export const INFORMACJA_POLUBIONE = 'W Polubionych utworach nowa wersja pojawi się na górze listy.';

/**
 * Dodanie przeszło, usunięcie niedostępnej nie — stan z A18 (F09-KA4).
 *
 * Tekst jest przepisany z A18 co do znaku. Przycisk obok niego usuwa TYLKO
 * niedostępny utwór: wybrana wersja już w Polubionych stoi, więc dodanie jej
 * drugi raz byłoby błędem.
 */
export const KOMUNIKAT_NIEUSUNIETY_UTWOR = 'Nowa wersja została dodana, ale nie udało się usunąć starej. Spróbuj ponownie.';

/** Napis przycisku ponowienia przy komunikacie z A18. */
export const ETYKIETA_USUN_NIEDOSTEPNY = 'Usuń starą wersję';

/** Playlista zmieniła się od wczytania — nie zapisujemy niczego (F06-KA4, A5). */
export const KOMUNIKAT_PLAYLISTA_ZMIENIONA = 'Playlista zmieniła się w międzyczasie. Sprawdź, czy utwór nadal stoi na tej pozycji.';

/** Wejście adresem na E4 cudzej playlisty: nie ma czego zapisywać (N5). */
export const KOMUNIKAT_CUDZA_PLAYLISTA = 'Playlista innej osoby — nie można jej zmienić';

/** Brak Premium: ▶ nieaktywne, informacja nad listą (karta F07 punkt 6, A14). */
export const KOMUNIKAT_BRAK_PREMIUM = 'Odsłuch w aplikacji wymaga konta Spotify Premium.';

/** Odtwarzacz nie zagrał (F07-KA5). Aplikacja nie ponawia sama. */
export const KOMUNIKAT_BLEDU_ODSLUCHU = 'Nie udało się odtworzyć. Spróbuj ponownie.';

/** Sesja bez uprawnień do odtwarzania — sprzed karty F07 (prototyp v5). */
export const KOMUNIKAT_BRAK_UPRAWNIEN_ODSLUCHU = 'Aby odsłuchiwać wersje w aplikacji, zaloguj się ponownie — '
  + 'potrzebne jest uprawnienie do odtwarzania.';
export const ETYKIETA_ZALOGUJ_PONOWNIE = 'Zaloguj ponownie';

/** Napisy przycisku odsłuchu i kolumny stanu (karta F07, prototyp v5). */
export const ETYKIETA_ODSLUCHAJ = 'Odsłuchaj';
export const ETYKIETA_PAUZA = 'Pauza';
export const ETYKIETA_WZNOW = 'Wznów';
export const ETYKIETA_ODTWARZANIE = 'Odtwarzanie…';
export const ETYKIETA_WSTRZYMANO = 'Wstrzymano';
export const ETYKIETA_WYBRANO = '✓ Wybrano';

/** Sekcja „Wyszukaj inny utwór samodzielnie” (karta F10, prototyp v5). */
export const NAGLOWEK_SZUKANIA_RECZNEGO = 'Wyszukaj inny utwór samodzielnie';
export const OPIS_SZUKANIA_RECZNEGO = 'Nie ma tu właściwej wersji? Wpisz wykonawcę, tytuł albo oba — '
  + 'pokażemy do 5 najnowszych dostępnych utworów.';
export const KOMUNIKAT_SZUKAM_UTWOROW = 'Szukamy utworów…';
export const KOMUNIKAT_BRAK_UTWOROW = 'Nie znaleźliśmy dostępnych utworów dla tych danych. Spróbuj wpisać inaczej.';
export const KOMUNIKAT_BLEDU_SZUKANIA_UTWOROW = 'Nie udało się wyszukać utworów. Spróbuj ponownie.';
export const KOMUNIKAT_PRZYBLIZONE = 'Brak dokładnych dopasowań — pokazujemy najbliższe wyniki wyszukiwania.';

/** Stan sekcji wyszukiwania, gdy nikt jeszcze nic nie wpisał. */
export const PUSTE_SZUKANIE_RECZNE = {
  wykonawca: '', tytul: '', stan: 'bezczynne', wyniki: [], przyblizone: false, blad: null,
};

/** Identyfikator informacji o odsłuchu — wiążemy ją z nieaktywnymi ▶. */
const ID_INFORMACJI_ODSLUCHU = 'informacja-odsluch';

/**
 * Stan „nic nie gra”. Eksportowany razem z `przyciskOdsluchu`,
 * `pasekOdtwarzacza` i `informacjaOdsluchu`, bo od 28.11.2026 (prośba
 * właściciela) E2 pokazuje odsłuch dokładnie tak samo jak E4 — jeden kod,
 * jeden wygląd.
 */
export const PUSTY_ODSLUCH = {
  adresUtworu: null, odtwarza: false, wstrzymany: false, wystartowal: false,
  pozycjaMs: 0, dlugoscMs: 0, przewijanie: false, blad: null,
};

/** Ikony z prototypu v5 (16 px wypełnione, 20 px obrysowane). */
function ikona(sciezki, wypelniona) {
  const rozmiar = wypelniona ? 16 : 20;
  const rysowanie = wypelniona
    ? 'fill="currentColor"'
    : 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  return `<svg width="${rozmiar}" height="${rozmiar}" viewBox="0 0 24 24" ${rysowanie} aria-hidden="true" focusable="false">${sciezki}</svg>`;
}
const IKONA = {
  odtworz: ikona('<path d="M7 4.5v15l13-7.5z"/>', true),
  pauza: ikona('<rect x="6" y="4.5" width="4" height="15" rx="1"/><rect x="14" y="4.5" width="4" height="15" rx="1"/>', true),
  stop: ikona('<rect x="5" y="5" width="14" height="14" rx="2"/>', true),
  wstecz: ikona('<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>', false),
  naprzod: ikona('<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/>', false),
};

/** Czas „m:ss” na pasku odtwarzacza. */
export function formatCzasu(ms) {
  const sekundy = Math.max(0, Math.floor((ms || 0) / 1000));
  return `${Math.floor(sekundy / 60)}:${String(sekundy % 60).padStart(2, '0')}`;
}

/**
 * @param {object} opcje
 * @param {object|null} opcje.playlista — playlista, z której przyszła pozycja
 * @param {number|null} opcje.numer — numer pozycji na playliście (liczony od 1)
 * @param {object|null} opcje.utwor — niedostępny utwór z tej pozycji (model: sekcja 6)
 * @param {'e2'|'e3'} opcje.skad — ekran, z którego przyszedł użytkownik
 * @param {object[]} opcje.wersje — propozycje zamiennika (do 5, już uporządkowane)
 * @param {string|null} opcje.tryb — tryb dopasowania z `TRYB_DOPASOWANIA`
 * @param {boolean} opcje.szukanie — czy wyszukiwanie trwa
 * @param {{komunikat: string}|null} opcje.blad — błąd wyszukiwania
 * @param {string|null} opcje.wybrana — adres wybranej wersji (A1: domyślnie brak)
 * @param {boolean} opcje.zapisywanie — czy zapis właśnie trwa (karta F06)
 * @param {{komunikat: string, wariant?: string}|null} opcje.bladZapisu — nieudany zapis
 * @param {object|null} opcje.konto
 * @param {object|null} opcje.odsluch — stan z `stanOdsluchu()` (karta F07)
 * @param {boolean} opcje.uprawnieniaOdsluchu — czy sesja ma `streaming`
 *   i `user-modify-playback-state` (domyślnie tak)
 */
export function widokE4({
  playlista = null,
  numer = null,
  utwor = null,
  skad = 'e2',
  wersje = [],
  tryb = null,
  szukanie = false,
  blad = null,
  wybrana = null,
  zapisywanie = false,
  bladZapisu = null,
  konto = null,
  odsluch = null,
  uprawnieniaOdsluchu = true,
  szukanieReczne = null,
} = {}) {
  const powrot = adresPowrotu({ playlista, skad });

  if (!playlista || numer === null || !utwor) {
    return ekran({
      konto,
      playlista,
      skad,
      tresc: `
      ${komunikat('informacja', KOMUNIKAT_BRAK_POZYCJI, 'status')}
      ${przyciski({ powrot, etykietaPowrotu: 'Wróć', zapisMozliwy: false, pokazZapisz: false })}`,
    });
  }

  // Wejście adresem `#zamiennik/<cudza>/…`: playlisty innej osoby nie można
  // zmienić, więc nie ma tu „Zapisz” ani listy wersji (N5, tak samo jak E2).
  if (playlista.mozliwaEdycja === false) {
    return ekran({
      konto,
      playlista,
      skad,
      tresc: `
      ${komunikat('informacja', KOMUNIKAT_CUDZA_PLAYLISTA, 'status')}
      ${przyciski({ powrot, etykietaPowrotu: 'Wróć', zapisMozliwy: false, pokazZapisz: false })}`,
    });
  }

  return ekran({
    konto,
    playlista,
    skad,
    tresc: `
      <p class="zastepujesz">${opisZastepowanego({ utwor, playlista, numer })}</p>
      ${tresc({
    wersje, tryb, szukanie, blad, wybrana, powrot, zapisywanie, bladZapisu,
    premium: konto?.premium === true,
    uprawnieniaOdsluchu,
    odsluch: odsluch ?? PUSTY_ODSLUCH,
    reczne: szukanieReczne ?? PUSTE_SZUKANIE_RECZNE,
    // Polubione rozpoznajemy po rodzaju z modelu danych (specyfikacja sekcja 6),
    // nie po identyfikatorze — widok nie musi znać stałej z `biblioteka.js`.
    polubione: playlista?.rodzaj === 'polubione',
  })}`,
  });
}

/**
 * Nagłówek „Zastępujesz: …” (karta F05, punkt 1). Zwraca gotowy HTML
 * z wyróżnionym tytułem — treść jest wyliczana osobno, żeby test mógł
 * sprawdzić sam tekst.
 */
export function opisZastepowanego({ utwor, playlista, numer }) {
  const tytul = tekst(utwor?.tytul ?? '');
  const wykonawca = tekst((utwor?.wykonawcy ?? []).join(', '));
  const nazwa = tekst(playlista?.nazwa ?? '');
  return `Zastępujesz: <strong>${tytul}</strong> — ${wykonawca} `
    + `(playlista: ${nazwa}, pozycja ${numer})`;
}

/** Adres ekranu, z którego przyszedł użytkownik (karta F05, punkt 5). */
export function adresPowrotu({ playlista = null, skad = 'e2' } = {}) {
  if (skad === 'e3') return '#niedostepne';
  return playlista ? `#playlista/${playlista.id}` : '#playlisty';
}

// ---------------------------------------------------------------------------

/** Wspólny szkielet ekranu: pasek konta, ścieżka, tytuł, treść, stopka z logo. */
function ekran({ konto, playlista, skad, tresc: trescEkranu }) {
  const poziomSrodkowy = skad === 'e3'
    ? { nazwa: 'Utwory niedostępne', adres: '#niedostepne' }
    : { nazwa: playlista?.nazwa ?? 'Playlista', adres: playlista ? `#playlista/${playlista.id}` : null };

  return `
    ${naglowekKonta(konto)}
    ${sciezka([
      { nazwa: 'Playlisty', adres: '#playlisty' },
      poziomSrodkowy,
      { nazwa: TYTUL_E4 },
    ])}
    <h1 class="tytul-strony">${TYTUL_E4}</h1>
    ${trescEkranu}
    ${stopka({ logo: true })}
  `;
}

function tresc({
  wersje, tryb, szukanie, blad, wybrana, powrot, zapisywanie = false, bladZapisu = null,
  premium = false, uprawnieniaOdsluchu = true, odsluch = PUSTY_ODSLUCH,
  polubione = false, reczne = PUSTE_SZUKANIE_RECZNE,
}) {
  // Wyniki wyszukiwania ręcznego (karta F10) działają jak wersje: ▶, wybór
  // i „Zapisz”. Sekcja stoi pod listą wersji w każdym stanie E4, tak jak
  // w prototypie v5 — także wtedy, gdy wersji nie ma albo ich szukanie się
  // nie udało, bo wtedy jest najbardziej potrzebna.
  const wyniki = reczne?.wyniki ?? [];
  const sekcjaReczna = sekcjaSzukaniaRecznego(reczne, wybrana, {
    odsluchMozliwy: premium && uprawnieniaOdsluchu, odsluch, zapisywanie,
  });

  if (szukanie) {
    return `
      ${komunikat('informacja', KOMUNIKAT_SZUKAM, 'status')}
      <div class="lista-wersji lista-wersji--szkielet" aria-hidden="true">
        <span class="skeleton skeleton--linia"></span>
        <span class="skeleton skeleton--linia"></span>
        <span class="skeleton skeleton--linia"></span>
      </div>
      ${sekcjaReczna}`;
  }

  if ((blad || wersje.length === 0) && wyniki.length === 0) {
    // „Spróbuj ponownie” ponawia samo wyszukiwanie; nic nie zostało zapisane.
    // F05-KA5: komunikat, brak „Zapisz”, „Wróć” na ekran źródłowy — dopóki
    // wyszukiwanie ręczne nie da czego wybrać.
    const naGorze = blad
      ? komunikat('blad', blad.komunikat ?? KOMUNIKAT_BLEDU_SZUKANIA, 'alert', true)
      : komunikat('informacja', KOMUNIKAT_BRAK_WERSJI, 'status');
    return `
      ${naGorze}
      ${sekcjaReczna}
      ${przyciski({ powrot, etykietaPowrotu: 'Wróć', zapisMozliwy: false, pokazZapisz: false })}`;
  }

  const ostrzezenie = wersje.length > 0 && tryb === TRYB_DOPASOWANIA.INNY_WYKONAWCA
    ? komunikat('ostrzezenie', KOMUNIKAT_INNI_WYKONAWCY, 'status')
    : '';

  // Informacja o odsłuchu stoi NAD listą wersji (design.md sekcja 13). Bez
  // Premium nie ma rady; bez uprawnień do odtwarzania — sesja sprzed karty
  // F07 — pomaga ponowne logowanie, więc stoi przy niej przycisk (prototyp v5).
  // Reszta E4 — wybór, „Zapisz”, album i rok — działa normalnie (A13, A14).
  const odsluchMozliwy = premium && uprawnieniaOdsluchu;

  const wybranaIstnieje = [...wersje, ...wyniki].some((w) => kluczWersji(w) === wybrana);

  // Komunikat nieudanego zapisu stoi NAD przyciskami i POD listą wersji
  // (design.md, sekcja 13 „Błąd zapisu”). Zaznaczenie zostaje: po błędzie
  // użytkownik ma kliknąć „Zapisz” jeszcze raz, a nie wybierać od nowa.
  // Przy braku połączenia specyfikacja (sekcja 9) wymaga przycisku „Spróbuj
  // ponownie” — tutaj powtarza on zapis, nie wyszukiwanie (znalezisko Z4
  // z weryfikacji Fazy C).
  //
  // Karta F09: stan z A18 ma własne działanie ponowienia — „Usuń starą wersję”
  // usuwa tylko niedostępny utwór, bo wybrana wersja już w Polubionych stoi.
  // Niesie je `bladZapisu.akcja`; bez niego wszystko działa jak w F06.
  const akcjaPonowienia = bladZapisu?.akcja
    ?? (bladZapisu?.ponowienie ? 'zapisz-zamiane' : null);

  const komunikatZapisu = bladZapisu
    ? komunikat(
      bladZapisu.wariant === 'ostrzezenie' ? 'ostrzezenie' : 'blad',
      bladZapisu.komunikat ?? KOMUNIKAT_BLEDU_ZAPISU,
      bladZapisu.wariant === 'ostrzezenie' ? 'status' : 'alert',
      akcjaPonowienia,
      null,
      bladZapisu.etykieta ?? 'Spróbuj ponownie',
    )
    : '';

  // Informacja z A17 stoi nad listą wersji, tak jak informacja o odsłuchu
  // (design.md sekcja 13: „Komunikat w treści — informacja”). Pokazujemy ją
  // przed zapisem, więc zostaje na ekranie także po nieudanym zapisie.
  const informacjaPolubionych = polubione
    ? komunikat('informacja', INFORMACJA_POLUBIONE, 'status')
    : '';

  // Wersji może nie być (albo ich szukanie się nie udało), a wyniki ręczne są:
  // wtedy na górze zostaje komunikat, a wybór i „Zapisz” działają na wynikach.
  let wersjeNaGorze;
  if (blad) wersjeNaGorze = komunikat('blad', blad.komunikat ?? KOMUNIKAT_BLEDU_SZUKANIA, 'alert', true);
  else if (wersje.length === 0) wersjeNaGorze = komunikat('informacja', KOMUNIKAT_BRAK_WERSJI, 'status');
  else wersjeNaGorze = listaWersji(wersje, wybrana, { odsluchMozliwy, odsluch, zapisywanie });

  return `
      ${ostrzezenie}
      ${informacjaOdsluchu({ premium, uprawnieniaOdsluchu })}
      ${informacjaPolubionych}
      ${wersjeNaGorze}
      ${sekcjaReczna}
      ${komunikatZapisu}
      ${przyciski({
        powrot,
        etykietaPowrotu: 'Anuluj',
        zapisMozliwy: wybranaIstnieje,
        pokazZapisz: true,
        zapisywanie,
      })}
      ${pasekOdtwarzacza([...wersje, ...wyniki], odsluch)}`;
}

/**
 * Informacja o odsłuchu nad listą: brak Premium albo brak uprawnień do
 * odtwarzania (karta F07 punkty 8–9). Pusta, gdy odsłuch jest możliwy.
 * `tekstUprawnien` pozwala E2 mówić o „utworach”, a nie o „wersjach”.
 */
export function informacjaOdsluchu({
  premium = false, uprawnieniaOdsluchu = true, tekstUprawnien = KOMUNIKAT_BRAK_UPRAWNIEN_ODSLUCHU,
} = {}) {
  if (!premium) {
    return komunikat('informacja', KOMUNIKAT_BRAK_PREMIUM, 'status', null, ID_INFORMACJI_ODSLUCHU);
  }
  if (!uprawnieniaOdsluchu) {
    return komunikat(
      'informacja', tekstUprawnien, 'status', 'zaloguj-ponownie',
      ID_INFORMACJI_ODSLUCHU, ETYKIETA_ZALOGUJ_PONOWNIE,
    );
  }
  return '';
}

/** Klucz wiersza wyboru: adres utworu, a gdy go nie ma — identyfikator. */
export function kluczWersji(wersja) {
  return wersja?.adres ?? wersja?.id ?? null;
}

function listaWersji(wersje, wybrana, {
  odsluchMozliwy = false, odsluch = PUSTY_ODSLUCH, zapisywanie = false,
  legenda = `Dostępne wersje (${wersje.length})`, ukrytaLegenda = false, prefiks = 'wersja',
} = {}) {
  const wiersze = wersje
    .map((wersja, nr) => wierszWersji(wersja, nr, wybrana, { odsluchMozliwy, odsluch, zapisywanie, prefiks }))
    .join('\n');
  const klasaLegendy = ukrytaLegenda ? 'lista-wersji__legenda wizualnie-ukryte' : 'lista-wersji__legenda';
  return `
      <fieldset class="lista-wersji">
        <legend class="${klasaLegendy}">${tekst(legenda)}</legend>
        ${wiersze}
      </fieldset>`;
}

/** Lupa z prototypu v5 — w polu wyszukiwarki, po lewej. */
const LUPA = '<svg class="wyszukiwarka__lupa" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" '
  + 'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
  + '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>';

/**
 * Sekcja „Wyszukaj inny utwór samodzielnie” (karta F10, prototyp v5).
 *
 * Dwa pola — „Wykonawca” i „Tytuł”; wystarczy jedno, od 2 znaków. Szukanie
 * rusza samo pół sekundy po ostatnim znaku albo od razu po Enterze — robi
 * to `main.js`, widok tylko pokazuje stan. Wyniki są w `aria-live`, żeby
 * czytnik ekranu powiedział, że się pojawiły. Pola mają stałe
 * identyfikatory: po odrysowaniu `main.js` oddaje fokus temu, w którym
 * użytkownik pisał.
 */
function sekcjaSzukaniaRecznego(reczne, wybrana, { odsluchMozliwy, odsluch, zapisywanie }) {
  const stan = reczne ?? PUSTE_SZUKANIE_RECZNE;
  const pole = (id, klucz, etykieta, podpowiedz) => `
          <label class="wyszukiwarka__pole" for="${id}">${etykieta}
            <span class="wyszukiwarka__ramka">
              <input id="${id}" class="wyszukiwarka__wejscie" type="search" autocomplete="off" spellcheck="false"
                     placeholder="${podpowiedz}" data-pole="${id}" value="${tekst(stan[klucz] ?? '')}"${zapisywanie ? ' disabled' : ''} />
              ${LUPA}
            </span>
          </label>`;

  let wyniki = '';
  if (stan.stan === 'szuka') {
    wyniki = `<p class="tekst-pomocniczy" role="status">${KOMUNIKAT_SZUKAM_UTWOROW}</p>`;
  } else if (stan.stan === 'blad') {
    wyniki = komunikat('blad', stan.blad?.komunikat ?? KOMUNIKAT_BLEDU_SZUKANIA_UTWOROW, 'alert', 'szukaj-recznie-ponow');
  } else if (stan.stan === 'gotowe' && (stan.wyniki ?? []).length === 0) {
    wyniki = `<p class="tekst-pomocniczy" role="status">${KOMUNIKAT_BRAK_UTWOROW}</p>`;
  } else if (stan.stan === 'gotowe') {
    wyniki = `
        ${stan.przyblizone ? komunikat('informacja', KOMUNIKAT_PRZYBLIZONE, 'status') : ''}
        ${listaWersji(stan.wyniki, wybrana, {
    odsluchMozliwy, odsluch, zapisywanie,
    legenda: `Wyniki wyszukiwania (${stan.wyniki.length})`, ukrytaLegenda: true, prefiks: 'wynik',
  })}`;
  }

  return `
      <section class="szukaj-recznie" aria-labelledby="szukaj-recznie-tytul">
        <h2 class="szukaj-recznie__tytul" id="szukaj-recznie-tytul">${NAGLOWEK_SZUKANIA_RECZNEGO}</h2>
        <p class="szukaj-recznie__opis">${OPIS_SZUKANIA_RECZNEGO}</p>
        <div class="wyszukiwarka" role="search">
          ${pole('szukaj-wykonawca', 'wykonawca', 'Wykonawca', 'np. Dawid Podsiadło')}
          ${pole('szukaj-tytul', 'tytul', 'Tytuł', 'np. Małomiasteczkowy')}
        </div>
        <div class="szukaj-recznie__wyniki" aria-live="polite">${wyniki}</div>
      </section>`;
}

/**
 * Jeden wiersz wersji — układ z prototypu v5 (s1.png):
 * ▶ | tytuł nad wykonawcą | album | rok | stan.
 *
 * Album, rok i wykonawca są wyraźnie widoczne przy każdej wersji — także
 * w trybie awaryjnym, gdzie łatwo o inny utwór o tym samym tytule (A13, R5).
 *
 * Cały wiersz wybiera wersję (`data-akcja="wybierz-wiersz"`); ▶ ma własną
 * akcję, więc odsłuch niczego nie wybiera (karta F07 punkt 4). Wiersz nie
 * zawiera zagnieżdżonych `<div>` — testy F05 czytają wiersz do pierwszego
 * `</div>`.
 */
function wierszWersji(wersja, nr, wybrana, {
  odsluchMozliwy = false, odsluch = PUSTY_ODSLUCH, zapisywanie = false, prefiks = 'wersja',
} = {}) {
  const klucz = kluczWersji(wersja);
  const id = `${prefiks}-${nr + 1}`;
  const tytul = tekst(wersja.tytul ?? '');
  const wykonawca = tekst((wersja.wykonawcy ?? []).join(', '));
  const album = tekst(wersja.album ?? '');
  const rok = wersja.rok ?? '';
  const zaznaczona = klucz !== null && klucz === wybrana;

  const adresOdsluchu = wersja.adres ?? null;
  const taWersja = adresOdsluchu !== null && odsluch?.adresUtworu === adresOdsluchu;
  const odsluchiwana = taWersja && Boolean(odsluch?.odtwarza);
  const gra = odsluchiwana && !odsluch?.wstrzymany;
  const wstrzymana = odsluchiwana && Boolean(odsluch?.wstrzymany);
  const blad = taWersja && Boolean(odsluch?.blad);

  // Kolumna stanu (prototyp v5): błąd > wstrzymano > odtwarzanie > wybrano.
  let stan = '';
  if (blad) stan = `<span class="wersja__stan wersja__stan--blad" role="alert">${KOMUNIKAT_BLEDU_ODSLUCHU}</span>`;
  else if (wstrzymana) stan = `<span class="wersja__stan wersja__stan--odsluch">${ETYKIETA_WSTRZYMANO}</span>`;
  else if (gra) stan = `<span class="wersja__stan wersja__stan--odsluch" role="status">${ETYKIETA_ODTWARZANIE}</span>`;
  else if (zaznaczona) stan = `<span class="wersja__stan wersja__stan--wybrana">${ETYKIETA_WYBRANO}</span>`;
  else stan = '<span class="wersja__stan"></span>';

  const klasy = ['wersja'];
  if (zaznaczona) klasy.push('wersja--wybrana');
  if (odsluchiwana) klasy.push('wersja--gra');

  return `
        <div class="${klasy.join(' ')}" data-akcja="wybierz-wiersz" data-wersja="${tekst(klucz ?? '')}">
          ${przyciskOdsluchu({
    adresOdsluchu, tytul, album, odsluchMozliwy: odsluchMozliwy && !zapisywanie, gra, wstrzymana,
  })}
          <label class="wersja__opis" for="${id}">
            <input type="radio" class="wersja__wybor wizualnie-ukryte" name="wersja" id="${id}"
                   data-akcja="wybierz-wersje" data-wersja="${tekst(klucz ?? '')}"
                   value="${tekst(klucz ?? '')}"${zaznaczona ? ' checked' : ''} />
            <span class="wersja__tytul">${tytul}</span>
            <span class="wersja__wykonawca">${wykonawca}</span>
          </label>
          <span class="wersja__album">${album}</span>
          <span class="wersja__rok">${rok}</span>
          ${stan}
        </div>`;
}

/**
 * ▶ w wierszu wersji (karta F07, prototyp v5).
 *
 * Grająca wersja ma ikonę pauzy na zielonym kole i ten sam przycisk ją
 * wstrzymuje; wstrzymana — ▶ na zielonym kole i wznowienie. Bez Premium albo
 * bez uprawnień przycisk jest nieaktywny, a `aria-describedby` wskazuje
 * informację nad listą (design.md sekcja 13). `aria-disabled` stoi obok
 * `disabled`, bo czytniki pomijają elementy wyłączone samym `disabled`.
 *
 * Nazwa dostępna zawiera tytuł i album, bo na liście stoi do pięciu wersji
 * tego samego utworu (prototyp v5).
 */
export function przyciskOdsluchu({ adresOdsluchu, tytul, album, odsluchMozliwy, gra, wstrzymana }) {
  if (!adresOdsluchu) return '<span class="przycisk-odsluch przycisk-odsluch--brak" aria-hidden="true"></span>';

  const etykieta = gra ? ETYKIETA_PAUZA : wstrzymana ? ETYKIETA_WZNOW : ETYKIETA_ODSLUCHAJ;
  const nieaktywny = odsluchMozliwy
    ? ''
    : ` disabled aria-disabled="true" aria-describedby="${ID_INFORMACJI_ODSLUCHU}"`;

  return `<button type="button" class="przycisk-odsluch${gra || wstrzymana ? ' przycisk-odsluch--gra' : ''}"
                  data-akcja="odsluchaj" data-wersja="${tekst(adresOdsluchu)}"
                  aria-label="${etykieta}: ${tytul}, ${album}"${nieaktywny}>${gra ? IKONA.pauza : IKONA.odtworz}</button>`;
}

/**
 * Pasek odtwarzacza na dole ekranu (prototyp v5, „wariant B”).
 *
 * Widać go, gdy trwa odsłuch jednej z wersji z listy. Przewijanie (⟲10, 10⟳,
 * suwak) jest nieaktywne, dopóki dźwięk nie ruszy — wcześniej odtwarzacz nie
 * zna długości utworu. Suwak i czasy mają identyfikatory, bo `main.js`
 * odświeża je co pół sekundy bez przerysowania ekranu — inaczej przeciągany
 * suwak uciekałby spod palca.
 */
export function pasekOdtwarzacza(wersje, odsluch) {
  if (!odsluch?.odtwarza || !odsluch.adresUtworu) return '';
  const wersja = wersje.find((w) => w.adres === odsluch.adresUtworu);
  if (!wersja) return '';

  const tytul = tekst(wersja.tytul ?? '');
  const meta = [(wersja.wykonawcy ?? []).join(', '), wersja.album, wersja.rok]
    .filter((w) => w !== undefined && w !== null && w !== '')
    .map((w) => tekst(w))
    .join(' · ');

  const dlugoscMs = odsluch.dlugoscMs || wersja.czasMs || 0;
  const dlugosc = Math.max(1, Math.round(dlugoscMs / 1000));
  const pozycja = Math.min(dlugosc, Math.floor((odsluch.pozycjaMs || 0) / 1000));
  const procent = (100 * pozycja) / dlugosc;
  const gotowy = Boolean(odsluch.wystartowal);
  const nieaktywny = gotowy ? '' : ' disabled';
  const etykietaPauzy = odsluch.wstrzymany ? ETYKIETA_WZNOW : ETYKIETA_PAUZA;

  return `
      <section class="odtwarzacz" aria-label="Odtwarzacz">
        <span class="odtwarzacz__info">
          <span class="odtwarzacz__tytul">${tytul}</span>
          <span class="odtwarzacz__meta">${meta}</span>
        </span>
        <span class="odtwarzacz__sterowanie">
          <span class="odtwarzacz__przyciski">
            <button type="button" class="odtwarzacz__skok" data-akcja="przewin-wstecz"
                    aria-label="Cofnij o 10 sekund"${nieaktywny}>${IKONA.wstecz}10</button>
            <button type="button" class="odtwarzacz__pauza" data-akcja="przelacz-pauze"
                    aria-label="${etykietaPauzy}: ${tytul}">${odsluch.wstrzymany ? IKONA.odtworz : IKONA.pauza}</button>
            <button type="button" class="odtwarzacz__skok" data-akcja="przewin-naprzod"
                    aria-label="Przewiń o 10 sekund"${nieaktywny}>10${IKONA.naprzod}</button>
          </span>
          <span class="odtwarzacz__czas">
            <small id="odtwarzacz-pozycja">${formatCzasu(pozycja * 1000)}</small>
            <input id="odtwarzacz-suwak" class="suwak" type="range" min="0" max="${dlugosc}" step="1"
                   value="${pozycja}" style="--pct:${procent}%" data-akcja="przewin-suwakiem"
                   aria-label="Pozycja odtwarzania"
                   aria-valuetext="${formatCzasu(pozycja * 1000)} z ${formatCzasu(dlugosc * 1000)}"${nieaktywny} />
            <small id="odtwarzacz-dlugosc">${formatCzasu(dlugosc * 1000)}</small>
          </span>
        </span>
        <span class="odtwarzacz__bok">
          <small class="odtwarzacz__dopisek">${DOPISEK_A16}</small>
          <button type="button" class="odtwarzacz__zamknij" data-akcja="zamknij-odtwarzacz"
                  aria-label="Zatrzymaj i zamknij odtwarzacz">${IKONA.stop}</button>
        </span>
      </section>`;
}

/**
 * Przyciski pod listą.
 *
 * „Zapisz” jest nieaktywny bez wyboru, a podpowiedź wyjaśnia dlaczego —
 * `aria-describedby` wiąże ją z przyciskiem, żeby czytnik ekranu przeczytał
 * ją razem z nim (karta F05 punkt 4).
 */
function przyciski({ powrot, etykietaPowrotu, zapisMozliwy, pokazZapisz, zapisywanie = false }) {
  // W trakcie zapisu przycisk pokazuje „Zapisywanie…” i jest nieaktywny
  // (design.md, sekcja 13). `aria-disabled` jest obok `disabled`, bo czytniki
  // ekranu pomijają elementy wyłączone samym `disabled`.
  const stanZapisu = zapisywanie
    ? ' disabled aria-disabled="true"'
    : (zapisMozliwy ? '' : ' disabled aria-describedby="podpowiedz-zapisu"');

  const zapisz = pokazZapisz
    ? `
        <button type="button" class="przycisk przycisk--glowny${zapisywanie ? ' przycisk--zapisywanie' : ''}"
                data-akcja="zapisz-zamiane"${stanZapisu}>
          ${zapisywanie ? ETYKIETA_ZAPISYWANIE : ETYKIETA_ZAPISZ}
        </button>`
    : '';

  const podpowiedz = pokazZapisz && !zapisywanie && !zapisMozliwy
    ? `<p class="tekst-pomocniczy" id="podpowiedz-zapisu">${PODPOWIEDZ_WYBORU}</p>`
    : '';

  return `
      <div class="akcje-ekranu">
        ${zapisz}
        <a class="przycisk przycisk--drugorzedny" data-akcja="wroc" href="${tekst(powrot)}">
          ${tekst(etykietaPowrotu)}
        </a>
      </div>
      ${podpowiedz}`;
}

/**
 * @param {string|boolean|null} ponowienieAkcja — działanie przycisku „Spróbuj
 *   ponownie”: `'odswiez'` powtarza wyszukiwanie, `'zapisz-zamiane'` powtarza
 *   zapis. `true` zostaje przy wyszukiwaniu, dla starszych wywołań.
 */
function komunikat(wariant, tresc, rola, ponowienieAkcja = null, identyfikator = null, etykieta = 'Spróbuj ponownie') {
  const ikony = { informacja: 'i', ostrzezenie: '!', blad: '!' };
  const akcja = ponowienieAkcja === true ? 'odswiez' : ponowienieAkcja;
  const ponowienie = akcja
    ? `
        <button type="button" class="przycisk przycisk--drugorzedny przycisk--maly" data-akcja="${akcja}">
          ${etykieta}
        </button>`
    : '';

  return `
      <div class="komunikat komunikat--${wariant}"${identyfikator ? ` id="${identyfikator}"` : ''} role="${rola}">
        <span class="komunikat__ikona" aria-hidden="true">${ikony[wariant] ?? 'i'}</span>
        <p class="komunikat__tresc">${tekst(tresc)}</p>
        ${ponowienie}
      </div>`;
}

function tekst(wartosc) {
  return String(wartosc)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
