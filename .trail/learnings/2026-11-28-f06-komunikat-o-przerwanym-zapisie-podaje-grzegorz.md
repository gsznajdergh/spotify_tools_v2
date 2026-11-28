---
title: "F06: komunikat o przerwanym zapisie podaje stan z tej chwili"
author: Grzegorz
date: 2026-11-28
branch: master
id: l-ede0593d
scope: repo
status: active
src: agent
touches:
  - src/spotify/zamiana.js
---

## Decided
Komunikat o przerwanym zapisie wybieramy po tym, czy cokolwiek zostało już dodane do playlisty (`przerwanaZamiana` w `src/spotify/zamiana.js`), a numery pozycji podajemy takie, na jakich nowa wersja stoi **w chwili komunikatu**, nie takie, jakie miała przed zapisem. Dopóki stary utwór nie został usunięty, lista jest dłuższa, więc wersja wstawiona wcześniej stoi dalej: przy pozycjach 15 i 25 nowe wersje są na 15 i 26.

## Tried and ruled out
Jeden komunikat na każdą nieudaną zamianę — „Nie udało się zapisać zmiany. Playlista jest bez zmian. Spróbuj ponownie.” Przy kolejności dodaj→usuń (DEC-20, D7) to zdanie bywa nieprawdą o prawdziwych danych użytkownika: nieudane usunięcie zostawia na playliście obie wersje, a porażka w połowie dodawania przy powtórzonym utworze zostawia jedną nową kopię.

## Watch out
Każda operacja złożona z kilku zapytań ma stan „w połowie” i ten stan potrzebuje własnego komunikatu — karta F09 (`PUT`/`DELETE /me/library`) stanie przed tym samym. Numery pozycji policzone przed zapisem są prawdziwe tylko wtedy, gdy zapis doszedł do końca. Znalezione w weryfikacji Fazy C karty F06 (Z1, Z10, Z13).
