---
title: "F01: miejsce na dane konta i logowanie w trybie atrapy"
author: Grzegorz
date: 2026-11-25
branch: master
id: l-3aafd5ed
scope: repo
status: active
src: agent
touches:
  - src/spotify/logowanie.js
  - src/main.js
  - src/spotify/zapytania.js
---

## Decided
Token dostępu i token odnawiania trzymamy w `sessionStorage` tej karty (decyzja D2 z planu), ale nazwę wyświetlaną, kraj i rodzaj konta **tylko w pamięci modułu** `src/spotify/logowanie.js`; po odświeżeniu strony czytamy je ponownie z `GET /me`. Powód: token i tak przeżywa odświeżenie, więc koszt to jedno zapytanie, a po wylogowaniu nie ma czego czyścić poza tokenami — test w `testy/niezmienniki-N6.test.js` sprawdza, że w pamięci karty nie ma ani nazwy, ani identyfikatora, ani kraju konta.

## Tried and ruled out
Przechwycenie logowania przez atrapę podstawioną pod `fetch` (D15). Przejście na `accounts.spotify.com/authorize` to nawigacja przeglądarki, a nie zapytanie `fetch`, więc atrapa go nie widzi. W trybie atrapy `src/main.js` sam wraca na własny adres z fikcyjnym kodem i dalej idzie dokładnie tą samą ścieżką co produkcja: odbiór kodu, `POST /api/token` w atrapie, token.

## Watch out
Zapytanie o token musi zostać w `src/spotify/zapytania.js` (funkcja `zapytajOToken`), choć idzie na inną domenę niż Web API: inaczej `fetch` wychodzi z drugiego pliku i bramka N3 w atrapie przestaje widzieć całość ruchu. Drugie: w `odbierzPowrot` adres strony trzeba czyścić z `code`, `state` i `error` przez podmianę adresu (`history.replaceState`), nie przez przeładowanie — inaczej ginie bieżący ekran, czego zabrania F01-KA5.
