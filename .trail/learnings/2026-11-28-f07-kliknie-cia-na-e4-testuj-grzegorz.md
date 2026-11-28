---
title: "F07: kliknięcia na E4 testuj przez kliknieto, nie przez widok"
author: Grzegorz
date: 2026-11-28
branch: master
id: l-63652905
scope: repo
status: active
src: agent
touches:
  - src/main.js
  - testy/f07-odsluch.test.js
---

## Decided
Wyb?r wersji na E4 klikni?ciem w wiersz obs?uguje `kliknieto` w `src/main.js` (akcja `wybierz-wiersz`); funkcja jest eksportowana dla test?w w `testy/f07-odsluch.test.js`.

## Watch out
Testy, kt?re tylko wywo?uj? `widokE4`, nie sprawdzaj?, czy klikni?cie cokolwiek robi: przepu?ci?y wiersz, kt?ry w og?le nie wybiera? wersji. Zachowanie klikni?? sprawdzaj przez `kliknieto`, nie przez sam HTML widoku.
