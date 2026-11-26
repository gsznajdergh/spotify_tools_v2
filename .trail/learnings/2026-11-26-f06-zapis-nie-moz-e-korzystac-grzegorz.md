---
title: "F06: zapis nie może korzystać z automatycznego ponawiania po 429"
author: Grzegorz
date: 2026-11-26
branch: master
id: l-08576017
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
Zapytania zapisu id? z `ponowienia: 0` (`zapiszZamiane` w `src/spotify/zamiana.js`), a 429 przy zapisie pokazuje komunikat o nieudanym zapisie (`komunikatZapisu` w `src/main.js`). Pow?d: wsp?lna warstwa `zapytaj` w `src/spotify/zapytania.js` domy?lnie ponawia po 429 dwa razy, dla ka?dej metody ? przy `POST` da?oby to drugi utw?r na playli?cie, a karta F06 wymaga braku automatycznego ponowienia (A4).

## Watch out
Ka?dy nowy zapis do Spotify musi sam wy??czy? ponawianie; domy?lne zachowanie warstwy zapyta? jest bezpieczne tylko dla odczyt?w. Dotyczy to karty F09 i jej `PUT`/`DELETE /me/library`.
