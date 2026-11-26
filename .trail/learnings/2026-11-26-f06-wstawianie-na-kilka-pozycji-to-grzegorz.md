---
title: "F06: wstawianie na kilka pozycji to osobny POST na każdą"
author: Grzegorz
date: 2026-11-26
branch: master
id: l-cae9384a
scope: repo
status: active
src: agent
touches:
  - README.md
  - docs/plan.md
  - src/main.js
  - src/style/app.css
  - src/widoki/e2.js
  - src/widoki/e3.js
  - src/widoki/e4.js
  - src/widoki/sesja.js
---

## Decided
Zamiana powt?rzonego utworu wstawia wybran? wersj? osobnym `POST` na ka?d? jego pozycj?, w kolejno?ci od najwy?szego numeru w d?? (`zapiszZamiane` w `src/spotify/zamiana.js`), a dopiero potem idzie jedno `DELETE` starego adresu. Pow?d: wstawienie przesuwa tylko pozycje stoj?ce za nim, wi?c numery jeszcze przed nami pozostaj? prawdziwe i nie trzeba ich przelicza?.

## Tried and ruled out
Jedno wywo?anie `POST` z powt?rzonym `uris` i jedn? warto?ci? `position` ? tak brzmia?a decyzja D8 w `docs/plan.md`. Obie kopie staj? wtedy obok siebie: na playli?cie ?Podr??e? nowa wersja wychodzi na pozycjach 15 i 16 zamiast 15 i 25, czyli F06-KA1 i N2 nie s? spe?nione. Sprawdzone na atrapie.

## Watch out
W tre?ci `POST /playlists/{id}/items` pole `position` jest w liczbie pojedynczej ? jedna liczba dla ca?ej listy `uris` ? wi?c ?wstaw w kilku miejscach? nie istnieje jako jedna operacja. Przy ocenie kosztu zapisu: jedna pozycja to 3 wywo?ania, ka?de kolejne wyst?pienie o jedno wi?cej.
