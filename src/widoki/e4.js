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
 * - atrybucja: link „PLAY ON SPOTIFY” przy każdej wersji, otwierany w nowej
 *   karcie, i logo Spotify w stopce (F05-KA6, docs/plan.md 2.12 i sekcja 10 P4).
 *
 * Dlaczego etykieta linku jest po angielsku: wytyczne Spotify dopuszczają
 * tylko „OPEN SPOTIFY”, „PLAY ON SPOTIFY” i „LISTEN ON SPOTIFY”. To nazwany
 * wyjątek od A9, dopisany do specyfikacji w sekcji 9.
 *
 * Wybór jest listą pól `radio` w `fieldset`, a nie klikalnymi wierszami:
 * przeglądarka daje wtedy sama obsługę klawiatury (strzałki, spacja), wybór
 * jednokrotny i odczyt przez czytnik ekranu (karta F05 punkt 4).
 *
 * Karta F06 dokłada stany zapisu: „Zapisz” w trakcie zapisu pokazuje
 * „Zapisywanie…” i jest nieaktywny, a po nieudanym zapisie nad przyciskami
 * staje komunikat błędu i zaznaczona wersja zostaje zaznaczona (design.md,
 * sekcja 13 „Błąd zapisu”). Na playliście, której nie można edytować, „Zapisz”
 * nie pojawia się wcale (N5) — tak samo jak „Zamień” na E2.
 *
 * Sam zapis robi `src/spotify/zamiana.js`; widok tylko pokazuje jego stan.
 * Bez kliknięcia „Zapisz” nie dzieje się nic (N1).
 *
 * Karta F07 dokłada odsłuch: przy każdej wersji stoi ▶, a wiersz grającej
 * wersji pokazuje „Odtwarzanie…” i ■. Bez konta Premium przyciski są
 * nieaktywne, a nad listą stoi informacja o Premium (A14, design.md sekcja 13).
 * Samo odtwarzanie robi wbudowany odtwarzacz Spotify w ramce na dole strony —
 * widok go nie rysuje, bo ramka musi przeżyć odrysowanie ekranu
 * (`src/spotify/odtwarzacz.js`). Odsłuch nie zmienia wyboru i nic nie zapisuje (N1).
 *
 * Czego tu nie ma: informacji dla Polubionych (F09).
 *
 * Widok zwraca HTML jako tekst i nie dotyka DOM — testy nie potrzebują
 * przeglądarki.
 */

import { TRYB_DOPASOWANIA } from '../spotify/szukanie.js';
import { naglowekKonta, stopka } from './sesja.js';
import { sciezka } from './sciezka.js';

export const TYTUL_E4 = 'Wybierz zamiennik';

/** Etykieta linku do Spotify — po angielsku z wytycznych marki (F05-KA6). */
export const ETYKIETA_SPOTIFY = 'PLAY ON SPOTIFY';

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

/** Playlista zmieniła się od wczytania — nie zapisujemy niczego (F06-KA4, A5). */
export const KOMUNIKAT_PLAYLISTA_ZMIENIONA = 'Playlista zmieniła się w międzyczasie. Sprawdź, czy utwór nadal stoi na tej pozycji.';

/** Wejście adresem na E4 cudzej playlisty: nie ma czego zapisywać (N5). */
export const KOMUNIKAT_CUDZA_PLAYLISTA = 'Playlista innej osoby — nie można jej zmienić';

/** Brak Premium: ▶ nieaktywne, informacja nad listą (karta F07 punkt 6, A14). */
export const KOMUNIKAT_BRAK_PREMIUM = 'Odsłuch w aplikacji wymaga konta Spotify Premium.';

/** Odtwarzacz nie zagrał (F07-KA5). Aplikacja nie ponawia sama. */
export const KOMUNIKAT_BLEDU_ODSLUCHU = 'Nie udało się odtworzyć. Spróbuj ponownie.';

/** Napisy przycisku odsłuchu i stanu wiersza (karta F07 punkty 1–3). */
export const ETYKIETA_ODTWORZ = 'Odtwórz';
export const ETYKIETA_ZATRZYMAJ = 'Zatrzymaj';
export const ETYKIETA_ODTWARZANIE = 'Odtwarzanie…';

/** Identyfikator informacji o Premium — wiążemy ją z nieaktywnymi ▶. */
const ID_INFORMACJI_PREMIUM = 'informacja-premium';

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
 * @param {{adresUtworu: string|null, odtwarza: boolean, blad: object|null}} opcje.odsluch
 *   — stan odsłuchu z `src/spotify/odtwarzacz.js` (karta F07)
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
    odsluch: odsluch ?? { adresUtworu: null, odtwarza: false, blad: null },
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
  premium = false, odsluch = { adresUtworu: null, odtwarza: false, blad: null },
}) {
  if (szukanie) {
    return `
      ${komunikat('informacja', KOMUNIKAT_SZUKAM, 'status')}
      <div class="lista-wersji lista-wersji--szkielet" aria-hidden="true">
        <span class="skeleton skeleton--linia"></span>
        <span class="skeleton skeleton--linia"></span>
        <span class="skeleton skeleton--linia"></span>
      </div>`;
  }

  if (blad) {
    // „Spróbuj ponownie” ponawia samo wyszukiwanie; nic nie zostało zapisane.
    return `
      ${komunikat('blad', blad.komunikat ?? KOMUNIKAT_BLEDU_SZUKANIA, 'alert', true)}
      ${przyciski({ powrot, etykietaPowrotu: 'Wróć', zapisMozliwy: false, pokazZapisz: false })}`;
  }

  if (wersje.length === 0) {
    // F05-KA5: komunikat, brak „Zapisz”, „Wróć” na ekran źródłowy.
    return `
      ${komunikat('informacja', KOMUNIKAT_BRAK_WERSJI, 'status')}
      ${przyciski({ powrot, etykietaPowrotu: 'Wróć', zapisMozliwy: false, pokazZapisz: false })}`;
  }

  const ostrzezenie = tryb === TRYB_DOPASOWANIA.INNY_WYKONAWCA
    ? komunikat('ostrzezenie', KOMUNIKAT_INNI_WYKONAWCY, 'status')
    : '';

  // Informacja o Premium stoi NAD listą wersji (design.md sekcja 13,
  // „Informacja »Odsłuch wymaga konta Premium«”). Reszta E4 — wybór, „Zapisz”,
  // album i rok przy każdej wersji — działa normalnie (A13, A14, F07-KA3).
  const informacjaPremium = premium
    ? ''
    : komunikat('informacja', KOMUNIKAT_BRAK_PREMIUM, 'status', null, ID_INFORMACJI_PREMIUM);

  const wybranaIstnieje = wersje.some((w) => kluczWersji(w) === wybrana);

  // Komunikat nieudanego zapisu stoi NAD przyciskami i POD listą wersji
  // (design.md, sekcja 13 „Błąd zapisu”). Zaznaczenie zostaje: po błędzie
  // użytkownik ma kliknąć „Zapisz” jeszcze raz, a nie wybierać od nowa.
  // Przy braku połączenia specyfikacja (sekcja 9) wymaga przycisku „Spróbuj
  // ponownie” — tutaj powtarza on zapis, nie wyszukiwanie (znalezisko Z4
  // z weryfikacji Fazy C).
  const komunikatZapisu = bladZapisu
    ? komunikat(
      bladZapisu.wariant === 'ostrzezenie' ? 'ostrzezenie' : 'blad',
      bladZapisu.komunikat ?? KOMUNIKAT_BLEDU_ZAPISU,
      bladZapisu.wariant === 'ostrzezenie' ? 'status' : 'alert',
      bladZapisu.ponowienie ? 'zapisz-zamiane' : null,
    )
    : '';

  return `
      ${ostrzezenie}
      ${informacjaPremium}
      ${listaWersji(wersje, wybrana, { premium, odsluch })}
      ${komunikatZapisu}
      ${przyciski({
        powrot,
        etykietaPowrotu: 'Anuluj',
        zapisMozliwy: wybranaIstnieje,
        pokazZapisz: true,
        zapisywanie,
      })}`;
}

/** Klucz wiersza wyboru: adres utworu, a gdy go nie ma — identyfikator. */
export function kluczWersji(wersja) {
  return wersja?.adres ?? wersja?.id ?? null;
}

function listaWersji(wersje, wybrana, { premium = false, odsluch = {} } = {}) {
  const wiersze = wersje
    .map((wersja, nr) => wierszWersji(wersja, nr, wybrana, { premium, odsluch }))
    .join('\n');
  return `
      <fieldset class="lista-wersji">
        <legend class="lista-wersji__legenda">Dostępne wersje (${wersje.length})</legend>
        ${wiersze}
      </fieldset>`;
}

/**
 * Jeden wiersz wersji.
 *
 * Album, rok i wykonawca są wyraźnie widoczne przy każdej wersji — także
 * w trybie awaryjnym, gdzie łatwo o inny utwór o tym samym tytule (A13, R5).
 */
function wierszWersji(wersja, nr, wybrana, { premium = false, odsluch = {} } = {}) {
  const klucz = kluczWersji(wersja);
  const id = `wersja-${nr + 1}`;
  const tytul = tekst(wersja.tytul ?? '');
  const wykonawca = tekst((wersja.wykonawcy ?? []).join(', '));
  const album = tekst(wersja.album ?? '');
  const rok = wersja.rok ?? '';
  const zaznaczona = klucz !== null && klucz === wybrana;

  // Link do Spotify stoi OBOK etykiety, nie w niej: kliknięcie w etykietę
  // zaznacza pole radio, więc link w jej środku wybierałby wersję przy
  // otwieraniu nowej karty.
  const link = wersja.adresWSpotify
    ? `<a class="wersja__spotify" href="${tekst(wersja.adresWSpotify)}"
             target="_blank" rel="noopener noreferrer"
             aria-label="${ETYKIETA_SPOTIFY}: ${tytul} — ${wykonawca}">${ETYKIETA_SPOTIFY}</a>`
    : '';

  const adresOdsluchu = wersja.adres ?? null;
  const graTaWersja = Boolean(odsluch?.odtwarza) && odsluch?.adresUtworu === adresOdsluchu && adresOdsluchu !== null;
  const bladTejWersji = odsluch?.blad?.adresUtworu === adresOdsluchu && adresOdsluchu !== null;

  return `
        <div class="wersja${zaznaczona ? ' wersja--wybrana' : ''}${graTaWersja ? ' wersja--gra' : ''}">
          <input type="radio" class="wersja__wybor" name="wersja" id="${id}"
                 data-akcja="wybierz-wersje" data-wersja="${tekst(klucz ?? '')}"
                 value="${tekst(klucz ?? '')}"${zaznaczona ? ' checked' : ''} />
          <label class="wersja__opis" for="${id}">
            <span class="wersja__tytul">${tytul}</span>
            <span class="wersja__wykonawca">${wykonawca}</span>
            <span class="wersja__album">${album}</span>
            <span class="wersja__rok">${rok}</span>
          </label>
          ${przyciskOdsluchu({
    adresOdsluchu, tytul, wykonawca, premium, graTaWersja,
  })}
          ${graTaWersja ? `<span class="wersja__stan" role="status">${ETYKIETA_ODTWARZANIE}</span>` : ''}
          ${link}
          ${bladTejWersji ? `<p class="wersja__blad" role="alert">${KOMUNIKAT_BLEDU_ODSLUCHU}</p>` : ''}
        </div>`;
}

/**
 * Przycisk odsłuchu w wierszu wersji (karta F07, punkty 1–3).
 *
 * Grająca wersja ma ■ i zatrzymuje odsłuch; pozostałe mają ▶. Bez Premium
 * przycisk jest nieaktywny i `aria-describedby` wiąże go z informacją nad
 * listą, żeby czytnik ekranu powiedział, dlaczego (design.md sekcja 13).
 * `aria-disabled` stoi obok `disabled`, bo czytniki pomijają elementy
 * wyłączone samym `disabled` — tak samo jak przy „Zapisz” w karcie F06.
 *
 * Nazwa dostępna zawiera tytuł i wykonawcę, bo na liście jest do pięciu
 * wersji tego samego utworu i samo „Odtwórz” nie pozwoliłoby ich odróżnić.
 */
function przyciskOdsluchu({ adresOdsluchu, tytul, wykonawca, premium, graTaWersja }) {
  if (!adresOdsluchu) return '';

  const etykieta = graTaWersja ? ETYKIETA_ZATRZYMAJ : ETYKIETA_ODTWORZ;
  const stan = premium
    ? ''
    : ` disabled aria-disabled="true" aria-describedby="${ID_INFORMACJI_PREMIUM}"`;

  return `
          <button type="button" class="przycisk-odsluch${graTaWersja ? ' przycisk-odsluch--gra' : ''}"
                  data-akcja="${graTaWersja ? 'zatrzymaj-odsluch' : 'odsluchaj'}"
                  data-wersja="${tekst(adresOdsluchu)}"
                  aria-label="${etykieta}: ${tytul} — ${wykonawca}"${stan}>
            <span aria-hidden="true">${graTaWersja ? '■' : '▶'}</span>
          </button>`;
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
function komunikat(wariant, tresc, rola, ponowienieAkcja = null, identyfikator = null) {
  const ikony = { informacja: 'i', ostrzezenie: '!', blad: '!' };
  const akcja = ponowienieAkcja === true ? 'odswiez' : ponowienieAkcja;
  const ponowienie = akcja
    ? `
        <button type="button" class="przycisk przycisk--drugorzedny przycisk--maly" data-akcja="${akcja}">
          Spróbuj ponownie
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
