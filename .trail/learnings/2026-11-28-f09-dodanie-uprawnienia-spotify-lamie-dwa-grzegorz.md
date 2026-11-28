---
title: "F09: dodanie uprawnienia Spotify lamie dwa testy F01"
author: Grzegorz
date: 2026-11-28
branch: master
id: l-7e6f3814
scope: repo
status: active
src: agent
touches:
  - src/spotify/logowanie.js
  - testy/f01-logowanie.test.js
  - AGENTS.md
---

## Decided
Kart?, kt?ra dodaje uprawnienie Spotify do listy `UPRAWNIENIA` w `src/spotify/logowanie.js`, ko?czymy aktualizacj? dw?ch oczekiwa? w `testy/f01-logowanie.test.js` w tej samej sesji. Pow?d: D17 z planu z g?ry rozdziela uprawnienia mi?dzy karty, wi?c ta zmiana jest zapowiedziana, a nie jest obej?ciem zakazu zmieniania oczekiwanego wyniku testu z AGENTS.md.

## Watch out
Te dwa testy to ?prosi dok?adnie o uprawnienia z D17" (liczba uprawnie?) i test listy zakazanych. Pierwszy por?wnuje scope z `UPRAWNIENIA`, wi?c przechodzi zawsze, a ?amie si? na samej liczbie ? st?d b??d wygl?da na trywialny, cho? wskazuje realn? zmian? zakresu. Drugi trzeba przejrze? pod k?tem tytu?u: po karcie F09 nie m?wi ju? o bibliotece, bo ta dosz?a. W karcie F09 liczba posz?a z 8 na 10, wcze?niej w F07 z 7 na 8 (D39f) ? to ju? trzeci raz, wi?c warto sprawdzi? ten plik od razu po zmianie listy uprawnie?.
