---
title: "Faza C F06: wymaganie ze specyfikacji zostaje wymaganiem"
author: Grzegorz
date: 2026-11-28
branch: master
id: l-09a95b7a
scope: repo
status: active
src: agent
touches:
  - src/main.js
---

## Decided
Gdy weryfikacja zgłasza niespełnione wymaganie, a my uznajemy je za spełnione „w duchu”, uzasadnienie zapisujemy tam, gdzie stoi wymaganie, albo zmieniamy wymaganie za zgodą właściciela. Przy braku połączenia specyfikacja (sekcja 9) wymaga przycisku „Spróbuj ponownie” bez słowa „opcjonalnie”, więc argument zapisany w `docs/plan.md` go nie przeważył i przycisk dochodzi — powtarza zapis, nie wyszukiwanie (`komunikatZapisu` w `src/main.js`, `komunikat` w `src/widoki/e4.js`).

## Watch out
Pierwszeństwo z AGENTS.md (DEC > specyfikacja > karta > plan) działa też przeciwko własnym uzasadnieniom autora poprawki. Notatka w planie nie zamyka znaleziska o wymaganiu ze specyfikacji. Znalezione w drugiej turze weryfikacji Fazy C karty F06 (Z4), potwierdzone w trzeciej.
