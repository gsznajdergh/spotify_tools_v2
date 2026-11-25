---
title: "F02: atrapa zgodna z dokumentacją, nie z odpowiedzią serwera"
author: Grzegorz
date: 2026-11-25
branch: master
id: l-2f8ad016
scope: repo
status: active
src: agent
touches:
  - src/atrapa/fetch.js
  - src/atrapa/dane-startowe.js
  - src/spotify/dostepnosc.js
  - src/spotify/playlisty.js
---

## Decided
Kształt odpowiedzi sprawdzamy na prawdziwym koncie **przed** napisaniem atrapy dla danego punktu, a kod czyta nazwy pól tolerancyjnie: utwór pozycji z `item` albo `track` (`utworPozycji` w `src/spotify/dostepnosc.js`), liczbę utworów z `items.total` albo `tracks.total` (`src/spotify/playlisty.js`). Parametr `fields` prosi o utwór pod oboma nazwami — nazwa, której punkt nie zna, jest pomijana bez błędu. W atrapie przemianowanie siedzi na granicy odpowiedzi w `src/atrapa/fetch.js`, więc jej wewnętrzny magazyn (`_pozycje[].track`) może zostać przy starej nazwie. Prawdziwe nazwy pól spisane w `docs/plan.md` 2.17.

## Tried and ruled out
Poprawienie samego kodu aplikacji i zostawienie atrapy bez zmian. Wtedy testy dalej opisywałyby Spotify, które nie istnieje, i następny błąd tego rodzaju znowu przeszedłby przy zielonych testach.

## Watch out
Atrapa pisana z dokumentacji daje zielone testy przy zepsutej aplikacji: 124 testy przechodziły, a licznik na prawdziwym koncie pokazywał 0, bo atrapa i kod miały tę samą złą nazwę pola (`track` zamiast `item`). Nadal niesprawdzone na prawdziwym koncie: `GET /me/tracks` oraz zapis do biblioteki (karta F09 musi zacząć od tego) i odpowiedzi zapisu na playliście, czyli `POST` i `DELETE /playlists/{id}/items` (karta F06).
