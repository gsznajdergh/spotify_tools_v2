---
title: "F03: oficjalna paczka logo Spotify nie nadaje się do użycia wprost"
author: Grzegorz
date: 2026-11-25
branch: master
id: l-69e69cfc
scope: repo
status: active
src: agent
touches:
  - src/widoki/sesja.js
  - public/spotify-logo-zielone.svg
---

## Decided
Wariant logo do interfejsu robimy sami z pliku z materiałów Spotify i trzymamy w `public/spotify-logo-zielone.svg`, a `stopka()` w `src/widoki/sesja.js` wstawia go z zadeklarowaną szerokością ze stałej `LOGO_SPOTIFY`. Powód: kryterium F03-KA8 sprawdza zadeklarowaną szerokość, więc musi ona stać w jednym miejscu, a nie w każdym widoku osobno. Stopka z logo ma własne czarne tło, bo zielonego logo wolno użyć wyłącznie na czarnym albo białym tle, a tło aplikacji to `#121212`.

## Tried and ruled out
Wstawienie pobranego pliku wprost: plik z pełnym logo jest w czerni (`#231F20`) i na ciemnym tle aplikacji logo znika. Proszenie właściciela o pobranie kolejnego wariantu też odpadło — pobrany plik jest wektorem z jednym kolorem wypełnienia, więc podmiana koloru na `#1ED760` daje dokładnie ten wariant, który Spotify dopuszcza, bez ruszania kształtów.

## Watch out
Pliki z materiałów Spotify dla deweloperów są „framed”: mają prostokąt `opacity="0.1"` na całej powierzchni, który jest ilustracją pola ochronnego z wytycznych, a nie częścią logo — wrzucony do interfejsu wchodzi jako szara płyta. Trzeba go usunąć i przyciąć kadr do samego znaku, inaczej zadeklarowana szerokość obejmuje głównie puste marginesy i logo wychodzi mniejsze, niż wymagają wytyczne. Przy podmianie pliku na nowszy sprawdź jedno i drugie oraz to, czy kolor nadal pasuje do tła stopki.
