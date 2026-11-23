---
title: "Faza A: is_playable i parametr market"
author: Grzegorz
date: 2026-11-23
branch: master
id: l-e1561fa7
scope: repo
status: active
src: agent
touches:
  - docs/plan.md
---

## Decided
Dost?pno?? utworu czytamy z pola `is_playable` w odpowiedzi playlisty i Polubionych, podaj?c `market` r?wny krajowi konta odczytanemu raz z `GET /me`; regu?a siedzi w `src/spotify/dostepnosc.js`. Pow?d: bez parametru `market` Spotify nie stosuje podmiany wersji i nie zwraca tego pola, wi?c ka?dy utw?r wygl?da?by na niedost?pny.

## Tried and ruled out
Zbiorcze pobieranie utwor?w, ?eby sprawdza? ich dost?pno?? osobno od playlisty ? endpoint `GET /tracks` usuni?to w trybie deweloperskim w lutym 2026, a pytanie o ka?dy utw?r po kolei przy kilkudziesi?ciu playlistach po kilkaset utwor?w to tysi?ce zapyta?.

## Watch out
Pole `restrictions.reason` mo?e mie? warto?? `product` albo `explicit`, nie tylko `market`. W tych dw?ch przypadkach utw?r jest szary z powodu rodzaju konta lub filtra tre?ci i zamiana wersji niczego nie naprawi.
