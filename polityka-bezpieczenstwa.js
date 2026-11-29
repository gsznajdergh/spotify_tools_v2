/**
 * Polityka bezpieczeństwa treści (Content-Security-Policy) — znalezisko Z2
 * z audytu bezpieczeństwa (29.11.2026, checklista M4 · P2, sprawdzenie 10).
 *
 * Po co: token leży w `sessionStorage`, a SDK Spotify działa w tej samej
 * stronie. CSP mówi przeglądarce, skąd strona może ładować skrypty i obrazki
 * oraz dokąd może wysyłać dane. Jeśli na stronę trafi wstrzyknięty kod, nie
 * wczyta obcego skryptu i nie wyśle tokenu poza Spotify (druga linia obrony
 * obok ucieczki znaków w widokach i niezmiennika N3).
 *
 * Gdzie działa: wtyczka niżej dopisuje znacznik <meta> do index.html tylko
 * przy `npm run build` (i więc też w `npm run preview` i na Railway).
 * Tryb `npm run dev` zostaje bez CSP, bo Vite wstawia tam własne style
 * i połączenie do przeładowywania, które ta polityka by zablokowała.
 *
 * Ograniczenia znacznika <meta>: nie działa w nim `frame-ancestors` (ochrona
 * przed osadzeniem strony w cudzej ramce) ani raportowanie naruszeń — to
 * dałby dopiero nagłówek z serwera (Caddyfile na Railway).
 *
 * Domeny Spotify są te same co w `DOMENY_SPOTIFY` (src/atrapa/fetch.js, N3),
 * plus serwery okładek. Domeny, z których korzysta odtwarzacz SDK, są
 * szacunkiem — Spotify nie publikuje listy dla CSP. Gdy coś przestanie
 * działać na prawdziwym koncie, konsola pokaże „Refused to … Content Security
 * Policy”: dopisujemy wtedy tę jedną domenę, nigdy `*`.
 */

/** Dyrektywy polityki — każda w osobnej linii, żeby zmiana była czytelna w diffie. */
export const DYREKTYWY_CSP = [
  // Wszystko, czego nie wymienia osobna dyrektywa: tylko własny serwer.
  "default-src 'self'",
  // Skrypty: własne pliki z budowania i SDK odtwarzacza (karta F07).
  "script-src 'self' https://sdk.scdn.co",
  // Zapytania: Web API i wymiana kodu na token (F01, F02–F10).
  "connect-src 'self' https://api.spotify.com https://accounts.spotify.com",
  // Okładki playlist (F02) i ikony aplikacji (data: dla małych grafik z CSS).
  "img-src 'self' data: https://*.scdn.co https://*.spotifycdn.com",
  // Style: tylko plik CSS z budowania.
  "style-src 'self'",
  // Atrybuty style="…" w HTML: paski postępu w e1.js (wczytywanie) i e4.js
  // (suwak odtwarzacza). Styl w atrybucie nie wykonuje kodu, więc ryzyko jest małe.
  "style-src-attr 'unsafe-inline'",
  // SDK odtwarzacza osadza własną, ukrytą ramkę.
  'frame-src https://sdk.scdn.co',
  // Bez wtyczek (Flash, Java), bez podmiany adresu bazowego, formularze tylko do siebie.
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
];

/** Gotowa treść atrybutu `content` znacznika <meta>. */
export const POLITYKA_CSP = DYREKTYWY_CSP.join('; ');

/**
 * Wtyczka Vite: dopisuje CSP jako pierwszy znacznik w <head>, przed arkuszami
 * stylów i skryptem — polityka obowiązuje tylko zasoby wczytane po niej.
 */
export function wtyczkaCsp() {
  return {
    name: 'spotify-tools-csp',
    apply: 'build',
    transformIndexHtml() {
      return [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: POLITYKA_CSP },
          injectTo: 'head-prepend',
        },
      ];
    },
  };
}
