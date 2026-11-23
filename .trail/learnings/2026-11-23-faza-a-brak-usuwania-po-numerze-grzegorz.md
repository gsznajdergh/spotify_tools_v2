---
title: "Faza A: brak usuwania po numerze pozycji"
author: Grzegorz
date: 2026-11-23
branch: master
id: l-fbaf0ca4
scope: repo
status: active
src: agent
touches:
  - docs/plan.md
---

## Decided
Zamiana obejmuje wszystkie wyst?pienia tego samego niedost?pnego utworu na jednej playli?cie (DEC-20), a kolejno?? zapisu jest sta?a: najpierw dodanie wybranej wersji, potem usuni?cie starej; ca?o?? w `src/spotify/zamiana.js`. Pow?d: `DELETE /playlists/{id}/items` przyjmuje tylko adres utworu, wi?c usuni?cie jednego z dw?ch identycznych wpis?w nie jest mo?liwe, a kolejno?? dodaj?usu? chroni przed utrat? utworu, gdy drugi krok zawiedzie.

## Tried and ruled out
Pole `positions` w tre?ci ??dania usuni?cia ? nie ma go w dokumentacji i jest ignorowane, gdy si? je wy?le. `PUT /playlists/{id}/items` z list? adres?w nadpisuje ca?? playlist?, najwy?ej 100 utwor?w, i gubi daty dodania pozosta?ych pozycji.

## Watch out
Jedno `DELETE` starego adresu zabiera wszystkie jego wyst?pienia na tej playli?cie, wi?c licznik niedost?pnych trzeba zmniejszy? o liczb? usuni?tych pozycji, nie o jeden (N4).
