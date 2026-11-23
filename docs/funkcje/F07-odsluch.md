# F07 · Odsłuch w aplikacji przed wyborem
**Status:** do zrobienia · **Priorytet:** MVP-2 · **Złożoność:** wysoka → poziom Wysoki — nowe połączenie ze Spotify (odtwarzacz w przeglądarce), dodatkowe uprawnienia, zależność od rodzaju konta i wiele stanów
**Zależy od:** F05; sprawdzenie R8 w Fazie A · **Źródło:** brief (Ekran 4: odsłuch), prototyp E4, DEC-7, A13, A14, R8

## Do przeczytania
AGENTS.md · docs/specyfikacja.md: sekcja 6 (Konto Spotify: konto Premium), sekcja 7 (uprawnienia, N1), sekcja 8 (decyzja Fazy A nr 7), sekcja 12 (R8) · design.md: sekcja 6 (Przyciski — Play), sekcja 13 (Informacja „Odsłuch wymaga konta Premium”, Komunikat w treści) · prototyp: #zamiennik/0-3 · docs/plan.md: część F07

## Cel
Użytkownik z kontem Premium słyszy każdą wersję przed wyborem, więc nie zamienia utworu w ciemno.

## Zachowanie
1. Na E4 przy każdej wersji jest przycisk ▶.
2. Kliknięcie ▶ odtwarza tę wersję w aplikacji, wiersz pokazuje „Odtwarzanie…”, a ▶ zmienia się w ■; ■ zatrzymuje.
3. Jednocześnie gra tylko jedna wersja; ▶ przy innej zatrzymuje poprzednią.
4. Odsłuch nie zmienia wyboru i niczego nie zapisuje (N1).
5. Wyjście z E4 („Zapisz”, „Anuluj”, ścieżka nawigacji) zatrzymuje odtwarzanie.
6. Bez konta Premium: ▶ nieaktywne i informacja „Odsłuch w aplikacji wymaga konta Spotify Premium.”; reszta E4 działa (A14).

## Dane
Czyta „konto Premium” z Konta Spotify. Niczego nie zapisuje. Jeśli uprawnienie do odtwarzania obejmuje e-mail (R8), aplikacja go nie odczytuje ani nie wyświetla.

## Kryteria akceptacji
- F07-KA1 [test]: Gdy użytkownik z kontem Premium kliknie ▶ przy wersji 2, to atrapa odtwarzacza dostaje polecenie odtworzenia wersji 2, a wiersz pokazuje „Odtwarzanie…” i ■.
- F07-KA2 [test]: Gdy w trakcie odtwarzania wersji 2 użytkownik kliknie ▶ przy wersji 4, to wersja 2 się zatrzymuje, a gra wersja 4; wybór (np. wersja 1) się nie zmienia.
- F07-KA3 [test]: Gdy konto nie ma Premium, to przyciski ▶ są nieaktywne, a nad listą jest informacja „Odsłuch w aplikacji wymaga konta Spotify Premium.”; wybór i „Zapisz” działają normalnie.
- F07-KA4 [test]: Gdy użytkownik opuści E4 (Zapisz, Anuluj albo ścieżka nawigacji), to odtwarzanie się zatrzymuje.
- F07-KA5 [test]: Gdy odtwarzacz zgłosi błąd, to wiersz pokazuje „Nie udało się odtworzyć. Spróbuj ponownie.”, a reszta E4 działa; aplikacja nie ponawia sama.
- F07-KA6 [test]: Gdy przez całą wizytę na E4 użytkownik tylko odsłuchuje wersje, to nie ma żadnej operacji zapisu na playliście (N1).
- F07-KA7 [ręcznie]: Gdy właściciel z kontem Premium odsłucha wersję na swoim koncie, to słychać dźwięk w przeglądarce.

## Przypadki brzegowe i błędy
- Przeglądarka bez obsługi odtwarzacza: traktowana jak błąd odtwarzacza (F07-KA5); listę obsługiwanych przeglądarek podaje Faza A.
- Jeśli Faza A pokaże, że odsłuch przerywa muzykę grającą na innym urządzeniu użytkownika albo że odsłuch w przeglądarce nie jest możliwy, agent zgłasza to właścicielowi przed budową (R8); karta nie rozstrzyga tego sama.
- Szybkie kliknięcia ▶ przy różnych wersjach: gra tylko ostatnio wybrana.

## Ochrona danych
Poziom P0. Aplikacja prosi tylko o uprawnienia do odtwarzania z sekcji 7. Testy na atrapie odtwarzacza; konto „Użytkownik B” do testu braku Premium.

## Poza zakresem tej karty
Odsłuch na E2 i E3, pasek odtwarzacza, regulacja głośności, link „Otwórz w Spotify” zamiast odsłuchu (odrzucony w DEC-7).

## Jak sprawdzić ręcznie
1. W trybie atrapy jako Użytkownik A kliknij ▶ przy jednej wersji, potem przy drugiej: stan „Odtwarzanie…” przenosi się na drugą.
2. Jako Użytkownik B otwórz E4: ▶ są nieaktywne, widać informację o Premium, „Zapisz” działa po wyborze.
3. Na swoim prawdziwym koncie Premium sprawdź, czy słychać dźwięk.
