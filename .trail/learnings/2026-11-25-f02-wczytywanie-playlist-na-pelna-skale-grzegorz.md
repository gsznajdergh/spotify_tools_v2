---
title: "F02: wczytywanie playlist na pełną skalę"
author: Grzegorz
date: 2026-11-25
branch: master
id: l-7c41e9b2
scope: repo
status: active
src: agent
touches:
  - src/spotify/playlisty.js
  - src/spotify/dostepnosc.js
---

## Decided
Brak pola `is_playable` w odpowiedzi znaczy „utwór dostępny”, nie „niedostępny” (`src/spotify/dostepnosc.js`). Powód: pole przychodzi tylko z parametrem `market`, a błąd w drugą stronę wyszarzyłby całą bibliotekę i zawyżył licznik o wszystko, co w niej jest. Licznik liczy pozycje, nie wiersze, więc powtórzony utwór podnosi go o liczbę swoich wystąpień (`licznikNiedostepnych`) — na danych startowych daje to 12 przy 11 różnych utworach.

## Tried and ruled out
Wczytywanie playlist jedna po drugiej, po kolei: przy szacunku z planu (około 252 zapytania na konto z 40 playlistami) pierwsze wejście do aplikacji trwałoby zbyt długo. `src/spotify/playlisty.js` wczytuje po dwie równolegle (stała `ROWNOLEGLE`), zgodnie z szacunkiem z sekcji 2.6 planu.

## Watch out
Trzy próby wymagane przez F02-KA4 nie są liczone w `playlisty.js`, tylko wynikają z domyślnej wartości `ponowienia = 2` w `src/spotify/zapytania.js`: zmiana tej liczby cicho zmienia zachowanie opisane w karcie. Drugie: odmowa odczytu (403) pojedynczej playlisty jest pomijana, żeby nie psuć całego wczytania, ale odmowa dla wszystkich playlist musi dać komunikat — inaczej licznik 0 wygląda jak „sprawdziłem i nic nie ma”.
