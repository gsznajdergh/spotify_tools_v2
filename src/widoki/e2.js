/**
 * E2 — jedna playlista z zaznaczonymi utworami niedostępnymi
 * (specyfikacja sekcja 5; karta F03 punkty 1–2 i 5).
 *
 * Co jest na ekranie: ścieżka „Playlisty › [nazwa]” z klikalnym pierwszym
 * poziomem (W2), nagłówek z nazwą playlisty, lista pozycji w kolejności ze
 * Spotify (numer, tytuł, wykonawca, album, rok) i stopka z atrybucją Spotify
 * (F03-KA8).
 *
 * Wiersz utworu niedostępnego wygląda tak, jak ustala design.md sekcja 6
 * (zmiana z 23.11.2026): NIE przyciemniamy wiersza kryciem, bo tekst przestaje
 * spełniać WCAG AA, a niedostępne utwory są tu główną treścią. Zamiast tego
 * metadane w kolorze drugorzędnym, etykieta „Niedostępny” i przycisk „Zamień”
 * (Secondary, zawsze widoczny). Niedostępność jest rozpoznawalna nie tylko
 * kolorem — etykieta plus przycisk (specyfikacja, sekcja 9).
 *
 * Czego tu nie ma: pliki lokalne i odcinki podcastów są zwykłymi wierszami bez
 * „Zamień” (A8), a „Zamień” nie pojawia się na playliście, której nie można
 * edytować (N5).
 *
 * Wszystkie wiersze rysujemy od razu, bez stronicowania i bez wirtualizacji —
 * decyzja właściciela z 25.11.2026 (karta F03, „Przypadki brzegowe”: sposób
 * wyświetlania dużych list ustala plan). Ścieżka nawigacji jest przyklejona,
 * więc przy przewijaniu nie znika (W2).
 *
 * Odsłuch (dopisany 28.11.2026 na prośbę właściciela): każdy dostępny utwór
 * ma ▶ w pierwszej kolumnie, a po kliknięciu na dole ekranu pojawia się ten
 * sam pasek odtwarzacza co na E4 (karta F07). Przycisk, pasek i informacja
 * o Premium pochodzą z `e4.js`, żeby oba ekrany wyglądały i działały
 * identycznie. Niedostępny utwór nie ma ▶ — Spotify go nie odtworzy; plik
 * lokalny i odcinek podcastu też nie (A8). Odsłuch niczego nie zapisuje (N1).
 *
 * Widok zwraca HTML jako tekst i nie dotyka DOM — testy nie potrzebują
 * przeglądarki.
 */

import { RODZAJ_POZYCJI } from '../spotify/dostepnosc.js';
import { naglowekKonta, stopka, toast } from './sesja.js';
import { sciezka } from './sciezka.js';
import {
  ETYKIETA_ODTWARZANIE,
  ETYKIETA_WSTRZYMANO,
  KOMUNIKAT_BLEDU_ODSLUCHU,
  PUSTY_ODSLUCH,
  informacjaOdsluchu,
  pasekOdtwarzacza,
  przyciskOdsluchu,
} from './e4.js';

/** Sesja bez uprawnień do odtwarzania — wersja E2, mówi o utworach. */
export const KOMUNIKAT_BRAK_UPRAWNIEN_ODSLUCHU_E2 = 'Aby odsłuchiwać utwory w aplikacji, zaloguj się ponownie — '
  + 'potrzebne jest uprawnienie do odtwarzania.';

/** Komunikat z A2 — ten sam tekst co dopisek na kafelku E1. */
export const KOMUNIKAT_CUDZA = 'Playlista innej osoby — nie można jej sprawdzić';

/** Gdy adres wskazuje playlistę, której nie ma na liście wczytanych. */
export const KOMUNIKAT_BRAK = 'Nie znaleźliśmy tej playlisty.';

/**
 * @param {object} opcje
 * @param {object|null} opcje.playlista — playlista z `src/spotify/playlisty.js`
 *   razem z `pozycje` (model danych: specyfikacja, sekcja 6)
 * @param {object|null} opcje.konto — dane konta do paska z „Wyloguj”
 * @param {string|null} opcje.sukces — komunikat po udanej zamianie (karta F06)
 * @param {object|null} opcje.odsluch — stan z `stanOdsluchu()` (karta F07)
 * @param {boolean} opcje.uprawnieniaOdsluchu — czy sesja ma `streaming`
 */
export function widokE2({
  playlista = null, konto = null, sukces = null, odsluch = null, uprawnieniaOdsluchu = true,
} = {}) {
  if (!playlista) {
    return ekran({
      konto,
      nazwa: 'Playlista',
      tresc: komunikat(KOMUNIKAT_BRAK),
      sukces,
    });
  }

  // Zabezpieczenie na wejście adresem `#playlista/<cudza>`: cudzych playlist
  // nie ma na E1 (docs/plan.md 2.16), ale adres można wkleić albo mieć
  // w zakładkach. Wtedy pokazujemy powód i nie rysujemy listy (F03-KA2, A2).
  if (playlista.mozliwaEdycja === false) {
    return ekran({
      konto,
      nazwa: playlista.nazwa,
      tresc: komunikat(KOMUNIKAT_CUDZA),
      sukces,
    });
  }

  const pozycje = playlista.pozycje ?? [];

  if (pozycje.length === 0) {
    return ekran({
      konto,
      nazwa: playlista.nazwa,
      sukces,
      tresc: `
      <div class="stan-pusty">
        <p class="stan-pusty__tresc">Ta playlista jest pusta.</p>
      </div>`,
    });
  }

  const premium = konto?.premium === true;
  const stanOdsluchu = odsluch ?? PUSTY_ODSLUCH;
  const odsluchMozliwy = premium && uprawnieniaOdsluchu;

  return ekran({
    konto,
    nazwa: playlista.nazwa,
    tresc: `
    ${informacjaOdsluchu({ premium, uprawnieniaOdsluchu, tekstUprawnien: KOMUNIKAT_BRAK_UPRAWNIEN_ODSLUCHU_E2 })}
    ${lista(playlista, pozycje, { odsluchMozliwy, odsluch: stanOdsluchu })}
    ${pasekOdtwarzacza(pozycje.map((p) => p.utwor).filter(Boolean), stanOdsluchu)}`,
    sukces,
  });
}

/** Wspólny szkielet ekranu: ścieżka, tytuł, treść, stopka z logo Spotify. */
function ekran({ konto, nazwa, tresc, sukces = null }) {
  return `
    ${naglowekKonta(konto)}
    ${sciezka([
      { nazwa: 'Playlisty', adres: '#playlisty' },
      { nazwa },
    ])}
    <h1 class="tytul-strony">${tekst(nazwa)}</h1>
    ${tresc}
    ${stopka({ logo: true })}
    ${toast(sukces)}
  `;
}

function komunikat(tresc) {
  return `
      <div class="komunikat komunikat--informacja" role="status">
        <span class="komunikat__ikona" aria-hidden="true">i</span>
        <p class="komunikat__tresc">${tekst(tresc)}</p>
      </div>`;
}

function lista(playlista, pozycje, odsluchOpcje = {}) {
  const wiersze = pozycje.map((pozycja) => wiersz(playlista, pozycja, odsluchOpcje)).join('\n');
  return `
    <div class="lista-utworow">
      <div class="wiersz wiersz--naglowek" aria-hidden="true">
        <span class="wiersz__odsluch"></span>
        <span class="wiersz__numer">#</span>
        <span class="wiersz__tytul">Tytuł</span>
        <span class="wiersz__album">Album</span>
        <span class="wiersz__rok">Rok</span>
        <span class="wiersz__akcja"></span>
      </div>
      <ul class="lista-utworow__pozycje">
        ${wiersze}
      </ul>
    </div>`;
}

function wiersz(playlista, pozycja, { odsluchMozliwy = false, odsluch = PUSTY_ODSLUCH } = {}) {
  const utwor = pozycja.utwor ?? {};
  const zwyklyUtwor = pozycja.rodzaj === RODZAJ_POZYCJI.UTWOR;
  // Plik lokalny i odcinek podcastu zostają zwykłym wierszem bez „Zamień” (A8).
  const niedostepny = zwyklyUtwor && utwor.dostepny === false;

  const tytul = tekst(utwor.tytul ?? '');
  const wykonawca = tekst((utwor.wykonawcy ?? []).join(', '));
  const album = tekst(utwor.album ?? '');
  const rok = utwor.rok ?? '';

  const etykieta = niedostepny
    ? '<span class="znacznik znacznik--niedostepny">Niedostępny</span>'
    : '';

  // N5: bez „Zamień” na playliście, której nie można edytować. Tu playlista
  // zawsze jest do edycji (sprawdzone wyżej), ale warunek zostaje jawny.
  const zamien = niedostepny && playlista.mozliwaEdycja
    ? `<button type="button" class="przycisk przycisk--drugorzedny przycisk--maly"
                data-akcja="zamien" data-playlista="${tekst(playlista.id)}" data-numer="${pozycja.numer}"
                data-skad="e2"
                aria-label="Zamień: ${tytul} — ${wykonawca}">Zamień</button>`
    : '';

  // ▶ tylko przy utworze, który Spotify odtworzy: zwykły, dostępny, z adresem.
  const adresOdsluchu = zwyklyUtwor && !niedostepny && utwor.adres ? utwor.adres : null;
  const taPozycja = adresOdsluchu !== null && odsluch?.adresUtworu === adresOdsluchu;
  const odsluchiwana = taPozycja && Boolean(odsluch?.odtwarza);
  const gra = odsluchiwana && !odsluch?.wstrzymany;
  const wstrzymana = odsluchiwana && Boolean(odsluch?.wstrzymany);
  const bladOdsluchu = taPozycja && Boolean(odsluch?.blad);

  // Stan odsłuchu stoi w kolumnie akcji — dostępny utwór nie ma tam „Zamień”.
  let stan = '';
  if (bladOdsluchu) stan = `<span class="wersja__stan wersja__stan--blad" role="alert">${KOMUNIKAT_BLEDU_ODSLUCHU}</span>`;
  else if (wstrzymana) stan = `<span class="wersja__stan wersja__stan--odsluch">${ETYKIETA_WSTRZYMANO}</span>`;
  else if (gra) stan = `<span class="wersja__stan wersja__stan--odsluch" role="status">${ETYKIETA_ODTWARZANIE}</span>`;

  const przycisk = przyciskOdsluchu({
    adresOdsluchu, tytul, album, odsluchMozliwy, gra, wstrzymana,
  });

  const klasy = ['wiersz'];
  if (niedostepny) klasy.push('wiersz--niedostepny');
  if (odsluchiwana) klasy.push('wiersz--gra');

  return `
        <li class="${klasy.join(' ')}" data-numer="${pozycja.numer}">
          <span class="wiersz__odsluch">${przycisk}</span>
          <span class="wiersz__numer">${pozycja.numer}</span>
          <span class="wiersz__tytul">
            <span class="wiersz__nazwa">${tytul}</span>${etykieta}
            <span class="wiersz__wykonawca">${wykonawca}</span>
          </span>
          <span class="wiersz__album">${album}</span>
          <span class="wiersz__rok">${rok}</span>
          <span class="wiersz__akcja">${zamien || stan}</span>
        </li>`;
}

function tekst(wartosc) {
  return String(wartosc)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
