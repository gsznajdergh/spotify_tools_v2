---
title: "Faza C F06: oczekiwanie testu dotyczy przycisku, nie ekranu"
author: Grzegorz
date: 2026-11-26
branch: master
id: l-22773a9c
scope: repo
status: active
src: agent
touches:
  - testy/f06-zapis-zamiany.test.js
---

## Decided
Oczekiwanie w teście stawiamy na elemencie, którego dotyczy, nie na całym HTML ekranu: stan przycisku „Zapisz” sprawdzamy na wycinku z tym przyciskiem (`przyciskZapisu` w `testy/f06-zapis-zamiany.test.js`). Powód: `expect(html).not.toContain('aria-disabled="true"')` opisywało cały ekran E4, a `design.md` sekcja 13 wymaga tego atrybutu na przyciskach odsłuchu w karcie F07 — test F06 zaczynałby wtedy przegrywać bez własnej winy.

## Watch out
AGENTS.md zabrania zmieniania oczekiwanego wyniku istniejącego testu, żeby test przeszedł. Oczekiwanie postawione zbyt szeroko zamienia ten zakaz w pułapkę dla następnej karty: jedynym wyjściem jest wtedy albo zmiana zakazana, albo rezygnacja z wymagania wyglądu. Znalezione w weryfikacji Fazy C karty F06 (Z5).
