/**
 * E1 — playlisty i licznik niedostępnych (specyfikacja, sekcja 5; karta F02).
 *
 * Co jest na ekranie po karcie F02 (punkty 2–4 karty, design.md sekcja 13):
 * ścieżka nawigacji „Playlisty”, pasek akcji z przyciskiem „Utwory niedostępne”
 * z licznikiem i przyciskiem „Odśwież”, wskaźnik postępu „Sprawdzono X z Y
 * playlist” z paskiem, siatka kafelków playlist (skeleton dla jeszcze
 * niesprawdzonych) i stan pusty „Nie masz jeszcze playlist.”.
 *
 * Na E1 trafiają tylko playlisty, które użytkownik może poprawić: własne
 * (prywatne i publiczne) oraz cudze współtworzone — decyzja właściciela
 * z 25.11.2026 (docs/plan.md 2.16). Cudzych obserwowanych nie ma na liście;
 * kafelek bez liczby utworów z dopiskiem z A2 zostaje w kodzie, bo widok musi
 * sobie poradzić z playlistą bez liczby utworów (tak ją oddaje Spotify)
 * i sprawdza to test F00-KA1.
 *
 * Karta F09 dołożyła kafelek „Polubione utwory”. Widok nie wie o nim nic
 * szczególnego: Polubione przychodzą tu jako zwykły element listy playlist
 * (`rodzaj: 'polubione'`, zawsze do edycji), a o tym, że stoją na początku,
 * decyduje kolejność listy składanej w `src/main.js`. Ich niedostępne utwory
 * liczą się do licznika tą samą funkcją co playlisty (F09-KA1). Jedyny wyjątek
 * w widoku: Polubione bez ani jednego utworu nie są linkiem, bo nie ma czego
 * pokazać na E2 (F09-KA6).
 *
 * Karta F03 zrobiła kafelki klikalnymi: każdy jest linkiem na E2 pod adresem
 * `#playlista/<id>` (uwaga właściciela z 25.11.2026, docs/plan.md sekcja 9),
 * i dołożyła stopkę z atrybucją Spotify: E1 też pokazuje dane ze Spotify —
 * nazwy playlist i liczby utworów — więc logo należy się także tutaj
 * (F03-KA8 w brzmieniu z 25.11.2026).
 *
 * Przełącznik „Tylko playlisty z niedostępnymi utworami” (dopisany 28.11.2026
 * na prośbę właściciela, karta F02 punkt 5) zawęża siatkę do playlist —
 * i Polubionych — z co najmniej jednym niedostępnym utworem. Widok sam z siebie
 * pokazuje wszystko (`tylkoZNiedostepnymi = false`), żeby wywołania bez tej
 * opcji, w tym istniejące testy, widziały pełną siatkę; domyślne zaznaczenie
 * na żywym ekranie ustawia stan E1 w `src/main.js`.
 *
 * Widok zwraca HTML jako tekst i nie dotyka DOM — dzięki temu testy nie
 * potrzebują przeglądarki, a ekran rysuje się w jednym miejscu (main.js).
 */

import { niedostepnePozycje } from '../spotify/dostepnosc.js';
import { naglowekKonta, stopka } from './sesja.js';
import { sciezka } from './sciezka.js';

/** Ile kafelków-szkieletów pokazać, dopóki nie znamy nawet liczby playlist. */
const SKELETONY_NA_START = 3;

/**
 * @param {object} opcje
 * @param {Array} opcje.playlisty — playlisty z `src/spotify/playlisty.js`
 * @param {object|null} opcje.konto — dane konta do paska z „Wyloguj”
 * @param {number} opcje.licznik — liczba niedostępnych POZYCJI (A2, A8)
 * @param {{sprawdzone: number, wszystkie: number}|null} opcje.wczytywanie —
 *   stan wczytywania; `null`, gdy wczytywanie się skończyło
 * @param {{komunikat: string, ponowienie: boolean}|null} opcje.blad
 * @param {boolean} opcje.tylkoZNiedostepnymi — stan przełącznika: `true`
 *   pokazuje tylko playlisty z niedostępnymi utworami
 */
export function widokE1({
  playlisty = [],
  konto = null,
  licznik = 0,
  wczytywanie = null,
  blad = null,
  tylkoZNiedostepnymi = false,
} = {}) {
  const trwa = wczytywanie !== null;
  // Przełącznik ma sens dopiero, gdy jest co filtrować: na pustym koncie
  // zostaje sam komunikat „Nie masz jeszcze playlist.” (F02-KA3).
  const zPrzelacznikiem = trwa || playlisty.length > 0;

  return `
    ${naglowekKonta(konto)}
    ${sciezka([{ nazwa: 'Playlisty' }])}
    <h1 class="tytul-strony">Playlisty</h1>
    ${pasekAkcji(licznik, trwa)}
    ${zPrzelacznikiem ? przelacznik(tylkoZNiedostepnymi) : ''}
    ${blad ? komunikatBledu(blad) : ''}
    ${trwa ? postepWczytywania(wczytywanie) : ''}
    ${zawartosc(playlisty, trwa, tylkoZNiedostepnymi)}
    ${stopka({ logo: true })}
  `;
}

/**
 * Pasek akcji: „Utwory niedostępne” z licznikiem (jedyne zielone działanie na
 * E1) i „Odśwież”. W trakcie wczytywania „Odśwież” jest nieaktywny, żeby
 * drugie kliknięcie nie uruchomiło drugiego wczytywania (karta F02).
 */
function pasekAkcji(licznik, trwa) {
  const ile = Number.isFinite(licznik) ? licznik : 0;
  return `
    <div class="pasek-akcji">
      <button type="button" class="przycisk przycisk--glowny przycisk--z-licznikiem"
              data-akcja="niedostepne" aria-label="Utwory niedostępne: ${ile}">
        <span>Utwory niedostępne</span>
        <span class="licznik" aria-hidden="true">${ile}</span>
      </button>
      <button type="button" class="przycisk przycisk--drugorzedny" data-akcja="odswiez"
              ${trwa ? 'aria-disabled="true"' : ''}>
        Odśwież
      </button>
    </div>`;
}

/**
 * Przełącznik „Tylko playlisty z niedostępnymi utworami” (karta F02 punkt 5).
 * Stoi w osobnym wierszu pod paskiem akcji, czyli pod „Utwory niedostępne”,
 * a nie obok „Odśwież” — uwaga właściciela z 28.11.2026.
 *
 * Zwykłe pole wyboru z `role="switch"`: przeglądarka sama obsługuje Spację,
 * fokus i stan dla czytników ekranu, a wygląd przełącznika daje CSS.
 * Kliknięcie w napis też przełącza, bo całość jest w `<label>`. Zaznaczony
 * stan jest biały, nie zielony — zieleń na E1 należy tylko do „Utwory
 * niedostępne” (design.md sekcja 2, DEC-21).
 */
function przelacznik(zaznaczony) {
  return `
    <div class="filtr-playlist">
      <label class="przelacznik">
        <input type="checkbox" role="switch" class="przelacznik__pole"
               data-akcja="tylko-niedostepne" ${zaznaczony ? 'checked' : ''}>
        <span class="przelacznik__tor" aria-hidden="true"></span>
        <span class="przelacznik__napis">Tylko playlisty z niedostępnymi utworami</span>
      </label>
    </div>`;
}

/**
 * Czy kafelek zostaje w siatce przy włączonym filtrze.
 *
 * Playlistę bez niedostępnych utworów chowamy. Playlistę, której jeszcze nie
 * sprawdziliśmy (skeleton w trakcie wczytywania) albo której nie udało się
 * odczytać, zostawiamy: nie wiemy, ile ma niedostępnych, a karta każe nie
 * udawać zera. Liczymy tą samą funkcją co licznik, więc widoczne kafelki
 * nadal sumują się do licznika na pasku akcji.
 */
export function czyPokazacPrzyFiltrze(playlista) {
  if (!playlista?.wczytana || playlista.pominieta) return true;
  return niedostepnePozycje(playlista).length > 0;
}

/**
 * Wskaźnik postępu z A6 i D12: liczony w playlistach, pasek biały (to nie jest
 * działanie), bez spinnerów (design.md sekcja 13).
 */
function postepWczytywania({ sprawdzone = 0, wszystkie = 0 } = {}) {
  const procent = wszystkie > 0 ? Math.round((sprawdzone / wszystkie) * 100) : 0;
  return `
    <div class="postep">
      <p class="postep__tekst" role="status">Sprawdzono ${sprawdzone} z ${wszystkie} ${odmianaPlaylist(wszystkie)}</p>
      <div class="postep__pasek" role="progressbar" aria-label="Postęp wczytywania playlist"
           aria-valuemin="0" aria-valuemax="${wszystkie}" aria-valuenow="${sprawdzone}">
        <div class="postep__wypelnienie" style="width: ${procent}%"></div>
      </div>
    </div>`;
}

/** Komunikat w treści, wariant błąd, z opcjonalnym „Spróbuj ponownie”. */
function komunikatBledu({ komunikat, ponowienie = false }) {
  const przycisk = ponowienie
    ? `<button type="button" class="przycisk przycisk--drugorzedny przycisk--maly" data-akcja="odswiez">
           Spróbuj ponownie
         </button>`
    : '';
  return `
    <div class="komunikat komunikat--blad" role="alert">
      <span class="komunikat__ikona" aria-hidden="true">!</span>
      <p class="komunikat__tresc">${tekst(komunikat)}</p>
      ${przycisk}
    </div>`;
}

function zawartosc(playlisty, trwa, tylkoZNiedostepnymi = false) {
  if (playlisty.length === 0) {
    // Dopóki wczytywanie trwa, nie wiemy jeszcze, czy playlist nie ma —
    // pusty stan pokazujemy tylko po wczytaniu (F02-KA3).
    if (trwa) return siatka(Array.from({ length: SKELETONY_NA_START }, szkieletKafelka).join('\n'));
    return `
      <div class="stan-pusty">
        <p class="stan-pusty__tresc">Nie masz jeszcze playlist.</p>
      </div>`;
  }

  const widoczne = tylkoZNiedostepnymi ? playlisty.filter(czyPokazacPrzyFiltrze) : playlisty;
  if (widoczne.length === 0) {
    if (trwa) return siatka(Array.from({ length: SKELETONY_NA_START }, szkieletKafelka).join('\n'));
    // Playlisty są, tylko żadna nie ma czego poprawić — inny komunikat niż
    // przy pustym koncie, żeby nie sugerował, że playlisty zniknęły.
    return `
      <div class="stan-pusty">
        <p class="stan-pusty__tresc">Żadna playlista nie ma niedostępnych utworów.</p>
      </div>`;
  }

  const kafelki = widoczne
    .map((playlista) => (trwa && !playlista.wczytana ? szkieletKafelka() : kafelek(playlista)))
    .join('\n');
  return siatka(kafelki);
}

function siatka(kafelki) {
  return `
    <ul class="siatka-playlist">
      ${kafelki}
    </ul>`;
}

/** Kafelek jeszcze niesprawdzonej playlisty (design.md sekcja 6: Skeleton). */
function szkieletKafelka() {
  return `
      <li class="karta karta--szkielet" aria-hidden="true">
        <div class="karta__okladka skeleton"></div>
        <p class="karta__nazwa"><span class="skeleton skeleton--linia"></span></p>
        <p class="karta__opis"><span class="skeleton skeleton--linia skeleton--krotka"></span></p>
      </li>`;
}

function kafelek(playlista) {
  // O dopisku z A2 decyduje właściciel playlisty, a NIE brak liczby utworów:
  // Spotify w trybie deweloperskim nie podaje liczby utworów także dla
  // własnych playlist, więc warunek po samej liczbie dawał ten dopisek
  // wszędzie (błąd znaleziony na prawdziwym koncie 25.11.2026).
  const cudza = playlista.mozliwaEdycja === false;
  const opis = cudza
    // Cudzej playlisty nie da się odczytać w trybie deweloperskim (A2).
    ? 'Playlista innej osoby — nie można jej sprawdzić'
    : liczbaUtworow(iloscUtworow(playlista));

  // Liczbę niedostępnych liczymy tą samą funkcją, co licznik na pasku akcji
  // (`dostepnosc.js`), więc kafelki zawsze sumują się do niego — reguła z A2
  // i A8 ma jedno miejsce, a nie kopię w widoku.
  const niedostepne = niedostepnePozycje(playlista).length;
  const dopisek = niedostepne > 0
    ? `
        <p class="karta__opis karta__opis--niedostepne">${liczbaNiedostepnych(niedostepne)}</p>`
    : '';

  const srodek = `
        ${okladka(playlista)}
        <p class="karta__nazwa" title="${tekst(playlista.nazwa)}">${tekst(playlista.nazwa)}</p>
        <p class="karta__opis">${tekst(opis)}</p>${dopisek}`;

  // Kafelek prowadzi na E2 (karta F03 punkt 1). Zwykły link, a nie przycisk:
  // działa Ctrl+klik i „otwórz w nowej karcie”, a router i tak słucha zmiany
  // adresu. Cudzej playlisty nie otwieramy — nie ma czego na niej pokazać (A2).
  // Pustych Polubionych też nie: kafelek pokazuje „0 utworów” i nie otwiera E2
  // (F09-KA6). Pustej playlisty to nie dotyczy — tam E2 ma własny stan pusty
  // („Ta playlista jest pusta.”), a karta mówi tylko o Polubionych.
  const tresc = cudza || czyPustePolubione(playlista)
    ? srodek
    : `<a class="karta__link" href="#playlista/${tekst(playlista.id)}">${srodek}
        </a>`;

  return `
      <li class="karta ${cudza ? 'karta--cudza' : ''}" data-playlista="${tekst(playlista.id)}">
        ${tresc}
      </li>`;
}

/**
 * Czy to Polubione utwory bez ani jednego utworu — wtedy kafelek nie jest
 * linkiem (F09-KA6).
 *
 * Rodzaju sprawdzamy po polu z modelu danych (specyfikacja sekcja 6), nie po
 * identyfikatorze: widok nie powinien znać stałej z `biblioteka.js`.
 */
export function czyPustePolubione(playlista) {
  if (playlista?.rodzaj !== 'polubione') return false;
  return iloscUtworow(playlista) === 0;
}

/**
 * Okładka playlisty na kafelku (design.md sekcja 6: okładka 1:1, radius 6px).
 *
 * Grafikę oddaje Spotify w polu `images`; kafelek pokazuje ją bez nakładek
 * i bez przycinania, tak jak każą wytyczne Spotify (design.md sekcja 11).
 * Playlista bez okładki — pusta albo świeżo utworzona — dostaje zapas z nutką,
 * żeby siatka nie miała dziur.
 *
 * `alt` jest puste, a cały kwadrat ukryty dla czytników ekranu, bo nazwa
 * playlisty stoi w kafelku zaraz pod grafiką i nie ma powodu czytać jej dwa
 * razy. `loading="lazy"` oszczędza łącze przy koncie z wieloma playlistami:
 * siatka 40 kafelków to inaczej 40 grafik naraz.
 */
function okladka(playlista) {
  const grafika = playlista.okladka
    ? `<img class="karta__okladka-obraz" src="${tekst(playlista.okladka)}" alt=""
            loading="lazy" decoding="async">`
    : '♪';
  return `<div class="karta__okladka" aria-hidden="true">${grafika}</div>`;
}

/**
 * Ile utworów pokazać na kafelku.
 *
 * Najpierw liczba od Spotify; gdy jej nie podało (a na prawdziwym koncie nie
 * podaje jej nawet dla własnych playlist), bierzemy liczbę pozycji, które
 * wczytaliśmy — to ta sama liczba, tylko policzona u nas. Gdy playlisty nie
 * udało się odczytać, nie pokazujemy liczby zamiast zgadywać zero.
 */
export function iloscUtworow(playlista) {
  if (Number.isFinite(playlista.liczbaUtworow)) return playlista.liczbaUtworow;
  if (playlista.wczytana && !playlista.pominieta && Array.isArray(playlista.pozycje)) {
    return playlista.pozycje.length;
  }
  return null;
}

/**
 * Odmiana po polsku: 1 utwór, 2–4 utwory, 5 i więcej utworów.
 * `null` znaczy „nie wiemy, ile” — wtedy opis kafelka jest pusty.
 */
export function liczbaUtworow(ile) {
  if (ile === null || ile === undefined) return '';
  const reszta100 = ile % 100;
  const reszta10 = ile % 10;
  if (ile === 1) return '1 utwór';
  if (reszta10 >= 2 && reszta10 <= 4 && !(reszta100 >= 12 && reszta100 <= 14)) return `${ile} utwory`;
  return `${ile} utworów`;
}

/**
 * Ile niedostępnych utworów ma ta playlista — drugi wiersz opisu na kafelku
 * (karta F02 punkt 2, DEC-23). Odmiana jak w `liczbaUtworow`, tylko z
 * przymiotnikiem: 1 niedostępny utwór, 2–4 niedostępne utwory, 5 i więcej
 * niedostępnych utworów.
 *
 * Wiersz pojawia się dopiero od jednego niedostępnego utworu: na playliście
 * bez nich nie ma o czym pisać, a „0 niedostępnych” na każdym kafelku byłoby
 * szumem.
 */
export function liczbaNiedostepnych(ile) {
  const reszta100 = ile % 100;
  const reszta10 = ile % 10;
  if (ile === 1) return '1 niedostępny utwór';
  if (reszta10 >= 2 && reszta10 <= 4 && !(reszta100 >= 12 && reszta100 <= 14)) {
    return `${ile} niedostępne utwory`;
  }
  return `${ile} niedostępnych utworów`;
}

/** „z 1 playlisty”, ale „z 40 playlist” (karta F02, punkt 1). */
export function odmianaPlaylist(ile) {
  return ile === 1 ? 'playlisty' : 'playlist';
}

function tekst(wartosc) {
  return String(wartosc)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
