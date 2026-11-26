---
title: "F05: atrapa wyszukiwania i link atrybucji w wierszu wyboru"
author: Grzegorz
date: 2026-11-26
branch: master
id: l-296efccd
scope: repo
status: active
src: agent
touches:
  - src/widoki/e4.js
  - src/atrapa/fetch.js
---

## Decided
Lista wersji na E4 to `fieldset` z polami `radio` (`src/widoki/e4.js`), bo przegl?darka daje wtedy sama wyb?r jednokrotny, obs?ug? klawiatury i brak domy?lnego zaznaczenia wymagany w A1. Link ?PLAY ON SPOTIFY? stoi jako osobny element wiersza, obok etykiety.

## Tried and ruled out
Linku nie da si? umie?ci? w etykiecie pola `radio`: klikni?cie w etykiet? zaznacza wersj?, wi?c otwarcie nowej karty wybiera?oby j? po drodze. Odrzucone te? dopisanie si?dmej wersji do danych startowych atrapy ? zmieni?oby liczby, na kt?rych stoj? testy F02 i F03.

## Watch out
`atrapa.dopiszUtwor()` w `src/atrapa/fetch.js` zapisywa? wersje, ale `GET /v1/search` szuka? tylko po `NIEDOSTEPNE_DEF`, wi?c dopisanego utworu nie znajdowa? i test wygl?da? na b??d kodu. Atrapa zapami?tuje teraz tytu? dopisanego utworu. Druga pu?apka: `uri` w postaci `spotify:track:<id>` nie otworzy si? w przegl?darce ? adres linku bierze si? z `external_urls.spotify`, a w zapasie sk?ada si? z identyfikatora.
