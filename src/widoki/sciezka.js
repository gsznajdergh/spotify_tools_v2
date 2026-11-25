/**
 * Ścieżka nawigacji (W2, design.md sekcja 13).
 *
 * Karta F02 punkt 2 wymaga ścieżki „Playlisty” na E1, a tabela plików w
 * docs/plan.md sekcja 3 przypisuje ten plik karcie F03. Pierwszeństwo ma karta
 * (AGENTS.md), więc plik powstaje tutaj w wersji minimalnej: jeden poziom
 * bieżący, nieklikalny. Karta F03 dołoży poziomy wcześniejsze jako linki
 * („Playlisty › Poranek › Wybierz zamiennik”).
 *
 * Widok zwraca HTML jako tekst, bez dotykania DOM — testy nie potrzebują
 * przeglądarki.
 */

/**
 * @param {Array<{nazwa: string, adres?: string|null}>} poziomy — od lewej;
 *   ostatni jest bieżący i nigdy nie jest linkiem.
 */
export function sciezka(poziomy = []) {
  if (poziomy.length === 0) return '';

  const elementy = poziomy.map((poziom, nr) => {
    const ostatni = nr === poziomy.length - 1;
    const nazwa = tekst(poziom.nazwa);

    if (ostatni || !poziom.adres) {
      return `<span class="sciezka__poziom sciezka__poziom--biezacy"${ostatni ? ' aria-current="page"' : ''} title="${nazwa}">${nazwa}</span>`;
    }
    return `<a class="sciezka__poziom" href="${tekst(poziom.adres)}" title="${nazwa}">${nazwa}</a>`;
  });

  // Znak „›” jest dekoracją — czytnik ekranu ma czytać same nazwy poziomów.
  const rozdzielone = elementy.join('<span class="sciezka__znak" aria-hidden="true">›</span>');

  return `
    <nav class="sciezka" aria-label="Ścieżka nawigacji">
      ${rozdzielone}
    </nav>`;
}

function tekst(wartosc) {
  return String(wartosc)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
