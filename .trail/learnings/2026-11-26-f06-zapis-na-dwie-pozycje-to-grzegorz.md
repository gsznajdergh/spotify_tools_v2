---
title: "F06: zapis na dwie pozycje to dwa osobne POST"
author: Grzegorz
date: 2026-11-26
branch: master
id: l-8434cb35
scope: repo
status: active
replaces: l-cae9384a
src: agent
touches:
  - src/spotify/zamiana.js
---

## Decided
Zamiana powtórzonego utworu wstawia wybraną wersję osobnym `POST` na każdą jego pozycję, w kolejności od najwyższego numeru w dół (`zapiszZamiane` w `src/spotify/zamiana.js`), a dopiero potem idzie jedno `DELETE` starego adresu. Powód: wstawienie przesuwa tylko pozycje stojące za nim, więc numery jeszcze przed nami pozostają prawdziwe i nie trzeba ich przeliczać.

## Tried and ruled out
Jedno wywołanie `POST` z powtórzonym `uris` i jedną wartością `position` — tak brzmiała decyzja D8 w `docs/plan.md`. Obie kopie stają wtedy obok siebie: na playliście „Podróże” nowa wersja wychodzi na pozycjach 15 i 16 zamiast 15 i 25, czyli F06-KA1 i N2 nie są spełnione. Sprawdzone na atrapie.

## Watch out
W treści `POST /playlists/{id}/items` pole `position` jest w liczbie pojedynczej — jedna liczba dla całej listy `uris` — więc „wstaw w kilku miejscach” nie istnieje jako jedna operacja. Przy ocenie kosztu zapisu: jedna pozycja to 3 wywołania, każde kolejne wystąpienie o jedno więcej.
