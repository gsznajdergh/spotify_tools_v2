---
title: "F06: test czyta stan z atrapy, nie liczy go sam"
author: Grzegorz
date: 2026-11-28
branch: master
id: l-5089a186
scope: repo
status: active
src: agent
touches:
  - testy/f06-zapis-zamiany.test.js
---

## Decided
Oczekiwanie w teście porównuje numery z komunikatu z pozycjami odczytanymi z playlisty (`pozycjeWSpotify` w `testy/f06-zapis-zamiany.test.js`), razem ze sprawdzeniem liczby pozycji, żeby puste nie zgadzało się z pustym.

## Tried and ruled out
Oczekiwanie wyliczone w teście z numerów sprzed zapisu — `pozycje ${numery[0]} i ${numery[1]}`. Test był zielony, bo powtarzał dokładnie ten sam błąd co kod, i przepuścił znalezisko Z10: komunikat podawał pozycje 15 i 25, a nowe wersje stały na 15 i 26.

## Watch out
Test, który liczy oczekiwanie tą samą drogą co kod, sprawdza zgodność kodu z samym sobą, a nie z rzeczywistością. Przy liczbach, numerach i pozycjach czytaj stan ze źródła — tu z atrapy — zamiast przeliczać go w teście. Znalezione w drugiej turze weryfikacji Fazy C karty F06.
