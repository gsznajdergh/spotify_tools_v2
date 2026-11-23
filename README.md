# Spotify tools
Narzędzie w przeglądarce dla właściciela konta Spotify: zbiera niedostępne (szare) utwory ze wszystkich playlist w jednym miejscu, podpowiada dostępne wersje tego samego utworu i wstawia wybraną wersję na miejsce niedostępnej. Nieoficjalne narzędzie, niezwiązane ze Spotify.

## Wypróbuj
- Aplikacja: [uzupełnia: właściciel po publikacji (F08)]
- Konto: aplikacja nie ma własnych kont — logujesz się swoim kontem Spotify, jeśli właściciel dodał je do listy dostępu (najwyżej 5 osób). Lokalnie można ją wypróbować na danych demonstracyjnych w trybie atrapy (F00).
- Film demo: brak

## Główna ścieżka
Właściciel konta Spotify → loguje się przez Spotify → widzi swoje playlisty i licznik utworów niedostępnych → wybiera niedostępny utwór (z listy zbiorczej albo z playlisty) → porównuje do 5 dostępnych wersji → klika „Zapisz” → na prawdziwej playliście w Spotify nowa wersja stoi na miejscu starej, a licznik maleje o 1.

## Stan funkcji
| ID | Funkcja | Priorytet | Status | Weryfikacja |
|---|---|---|---|---|
| F00 | Fundament i zabezpieczenia | MVP-1 | do zrobienia | — |
| F01 | Logowanie i wylogowanie przez Spotify | MVP-1 | do zrobienia | — |
| F02 | Playlisty i licznik niedostępnych | MVP-1 | do zrobienia | — |
| F03 | Playlista i lista utworów niedostępnych | MVP-1 | do zrobienia | — |
| F04 | Lista utworów niedostępnych | — | scalona z F03 (DEC-5) | — |
| F05 | Wyszukiwanie zamienników | MVP-1 | do zrobienia | — |
| F06 | Zapis zamiany na playliście | MVP-1 | do zrobienia | [uzupełnia: Faza C — docs/weryfikacja/F06.md] |
| F07 | Odsłuch w aplikacji przed wyborem | MVP-2 | do zrobienia | — |
| F08 | Publikacja i dostęp dla kilku osób | MVP-2 | do zrobienia | — |
| F09 | Polubione utwory | MVP-2 | do zrobienia | [uzupełnia: Faza C — docs/weryfikacja/F09.md] |

## Zmiany względem specyfikacji
- Brak.

## Znane ograniczenia
- Z aplikacji korzysta najwyżej 5 osób (tryb deweloperski Spotify, DEC-14); każdą osobę dodaje ręcznie właściciel w panelu Spotify.
- Aplikacja działa tylko wtedy, gdy konto właściciela aplikacji w Spotify ma aktywne Premium (R7).
- Odsłuch wersji w aplikacji wymaga konta Spotify Premium (DEC-7).
- W Polubionych utworach nowa wersja pojawia się na górze listy, a nie na miejscu starej (A17).
- Dopasowanie po tytule może pokazać inny utwór o tym samym tytule; błędną zamianę cofa się w Spotify (R5).
- Tylko komputer i tryb ciemny; interfejs po polsku.
- Token w przeglądarce widzi każdy, kto ma dostęp do tego komputera i otwartej karty.
- Prototyp testowały 2 osoby, bez wyniku dla głównego założenia (R3).

## Bezpieczeństwo i dane
- Poziom ochrony danych: P0 — aplikacja nie ma własnej bazy i niczego nie przechowuje; dane zostają w Spotify.
- Bramka prawdziwych danych: jeszcze nie
- Weryfikacja całego MVP: [uzupełnia: Faza C — docs/weryfikacja/MVP.md]

## Jak uruchomić lokalnie
[uzupełnia: F00 — kroki od pobrania repozytorium, skopiowania .env.example do .env i wpisania identyfikatora aplikacji Spotify, przez włączenie trybu atrapy i załadowanie danych startowych, po uruchomienie aplikacji i testów]

## Dokumentacja
- Brief, prototyp i testy prototypu: docs/brief.md, prototyp/prototyp_v4.html, docs/wnioski-z-testow.md
- Wygląd: design.md
- Specyfikacja i karty funkcji: docs/specyfikacja.md, docs/funkcje/
- Plan techniczny: docs/plan.md
- Raporty weryfikacji: docs/weryfikacja/
- Testy aplikacji z ludźmi: docs/wnioski-z-testow-aplikacji.md
- Wnioski z pracy z agentem: `.trail/learnings/` (Trail-code)
