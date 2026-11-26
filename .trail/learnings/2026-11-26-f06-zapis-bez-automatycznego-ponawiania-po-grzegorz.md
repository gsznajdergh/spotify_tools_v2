---
title: "F06: zapis bez automatycznego ponawiania po 429"
author: Grzegorz
date: 2026-11-26
branch: master
id: l-1376b13c
scope: repo
status: active
replaces: l-08576017
src: agent
touches:
  - src/spotify/zamiana.js
---

## Decided
Zapytania zapisu idą z `ponowienia: 0` (`zapiszZamiane` w `src/spotify/zamiana.js`), a 429 i wyczerpany przydział pokazują komunikat o nieudanym zapisie (`komunikatZapisu` w `src/main.js`). Powód: wspólna warstwa `zapytaj` w `src/spotify/zapytania.js` domyślnie ponawia po 429 dwa razy, dla każdej metody — przy `POST` dałoby to drugi utwór na playliście, a karta F06 wymaga braku automatycznego ponowienia (A4).

## Watch out
`ponowienia: 0` nie wyłącza powtórzenia po 401: `zapytaj` odnawia wtedy token i wysyła to samo zapytanie jeszcze raz, niezależnie od metody. Przy zapisie jest to bezpieczne, bo 401 znaczy, że pierwsze zapytanie nie zostało wykonane — ale to nazwany wyjątek od A4, znaleziony w weryfikacji Fazy C (Z7) i opisany w `docs/plan.md`, sekcja 9. Każdy nowy zapis do Spotify musi sam wyłączyć ponawianie po 429; domyślne zachowanie warstwy zapytań jest bezpieczne tylko dla odczytów. Dotyczy karty F09 i jej `PUT`/`DELETE /me/library`.
