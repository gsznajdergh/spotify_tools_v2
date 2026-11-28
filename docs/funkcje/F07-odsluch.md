# F07 · Odsłuch w aplikacji przed wyborem
**Status:** zbudowana 28.11.2026 · **Priorytet:** MVP-2 · **Złożoność:** wysoka → poziom Wysoki — nowe połączenie ze Spotify (odtwarzacz w przeglądarce), zależność od rodzaju konta i wiele stanów. Dodatkowych uprawnień nie trzeba: wbudowany odtwarzacz nie korzysta z tokenu aplikacji (plan D33f)
**Zależy od:** F05; sprawdzenie R8 w Fazie A · **Źródło:** brief (Ekran 4: odsłuch), prototyp E4, DEC-7, A13, A14, R8

## Do przeczytania
AGENTS.md · docs/specyfikacja.md: sekcja 6 (Konto Spotify: konto Premium), sekcja 7 (uprawnienia, N1), sekcja 8 (decyzja Fazy A nr 7), sekcja 12 (R8) · design.md: sekcja 6 (Przyciski — Play), sekcja 13 (Informacja „Odsłuch wymaga konta Premium”, Komunikat w treści) · prototyp: #zamiennik/0-3 · docs/plan.md: część F07

## Cel
Użytkownik z kontem Premium słyszy każdą wersję przed wyborem, więc nie zamienia utworu w ciemno.

## Zachowanie
1. Na E4 przy każdej wersji jest przycisk ▶.
2. Kliknięcie ▶ odtwarza tę wersję we wbudowanym odtwarzaczu Spotify, pokazanym na dole strony. Odtwarzacz gra cały utwór, gdy użytkownik jest zalogowany na konto Premium w tej samej przeglądarce; w przeciwnym razie Spotify oddaje fragment około 30 sekund. Aplikacja nie ma na to wpływu i nie potrafi sprawdzić, który tryb dostał użytkownik — to sesja Spotify w przeglądarce, nie token aplikacji.
3. Jednocześnie gra tylko jedna wersja; ▶ przy innej zatrzymuje poprzednią.
4. Odsłuch nie zmienia wyboru i niczego nie zapisuje (N1).
5. Wyjście z E4 („Zapisz”, „Anuluj”, ścieżka nawigacji) zatrzymuje odtwarzanie.
6. Bez konta Premium: ▶ nieaktywne i informacja „Odsłuch w aplikacji wymaga konta Spotify Premium.”; reszta E4 działa (A14).

## Dane
Czyta „konto Premium” z Konta Spotify (`GET /me`, pole `product`, uprawnienie `user-read-private`). Niczego nie zapisuje. Wbudowany odtwarzacz nie dostaje tokenu aplikacji ani danych konta — tylko adres utworu (N3). Uprawnienie `streaming` nie jest potrzebne, bo nie używamy Web Playback SDK (plan D33f), więc nie dochodzi też pytanie o e-mail z R8.

## Kryteria akceptacji
- F07-KA1 [test]: Gdy użytkownik z kontem Premium kliknie ▶ przy wersji 2, to atrapa odtwarzacza dostaje polecenie odtworzenia wersji 2, a wiersz pokazuje „Odtwarzanie…” i ■.
- F07-KA2 [test]: Gdy w trakcie odtwarzania wersji 2 użytkownik kliknie ▶ przy wersji 4, to wersja 2 się zatrzymuje, a gra wersja 4; wybór (np. wersja 1) się nie zmienia.
- F07-KA3 [test]: Gdy konto nie ma Premium, to przyciski ▶ są nieaktywne, a nad listą jest informacja „Odsłuch w aplikacji wymaga konta Spotify Premium.”; wybór i „Zapisz” działają normalnie.
- F07-KA4 [test]: Gdy użytkownik opuści E4 (Zapisz, Anuluj albo ścieżka nawigacji), to odtwarzanie się zatrzymuje.
- F07-KA5 [test]: Gdy odtwarzacz zgłosi błąd albo nie wstanie, to wiersz pokazuje „Nie udało się odtworzyć. Spróbuj ponownie.”, a reszta E4 działa; aplikacja nie ponawia sama.
- F07-KA6 [test]: Gdy przez całą wizytę na E4 użytkownik tylko odsłuchuje wersje, to nie ma żadnej operacji zapisu na playliście (N1).
- F07-KA7 [ręcznie]: Gdy właściciel z kontem Premium odsłucha wersję na swoim koncie, to słychać dźwięk w przeglądarce. Przy okazji sprawdza dwie rzeczy, których atrapa nie pokaże: czy gra cały utwór, czy fragment (punkt 2), i czy odsłuch przerywa muzykę na innym urządzeniu (pytanie P3 z planu).

## Przypadki brzegowe i błędy
- Przeglądarka bez obsługi odtwarzacza: traktowana jak błąd odtwarzacza (F07-KA5); listę obsługiwanych przeglądarek podaje Faza A.
- Jeśli Faza A pokaże, że odsłuch przerywa muzykę grającą na innym urządzeniu użytkownika albo że odsłuch w przeglądarce nie jest możliwy, agent zgłasza to właścicielowi przed budową (R8); karta nie rozstrzyga tego sama.
- Szybkie kliknięcia ▶ przy różnych wersjach: gra tylko ostatnio wybrana.

## Ochrona danych
Poziom P0. Karta nie dokłada ani jednego uprawnienia: rodzaj konta czytamy przez `user-read-private`, które aplikacja ma od F01, a wbudowany odtwarzacz nie widzi tokenu ani danych konta. Do odtwarzacza idzie wyłącznie adres utworu (N3). Testy na atrapie odtwarzacza; konto „Użytkownik B” do testu braku Premium.

## Poza zakresem tej karty
Odsłuch na E2 i E3, własne kontrolki odtwarzania (pasek postępu, regulacja głośności, przewijanie — to, co aplikacja rysowałaby sama), link „Otwórz w Spotify” zamiast odsłuchu (odrzucony w DEC-7). Sam pasek z wbudowanym odtwarzaczem Spotify jest w zakresie od 28.11.2026 (decyzja właściciela, plan D33f) — wcześniej karta wykluczała go, co było sprzeczne z punktem 2 „Zachowania”.

## Jak sprawdzić ręcznie
1. W trybie atrapy jako Użytkownik A kliknij ▶ przy jednej wersji, potem przy drugiej: stan „Odtwarzanie…” przenosi się na drugą.
2. Jako Użytkownik B otwórz E4: ▶ są nieaktywne, widać informację o Premium, „Zapisz” działa po wyborze.
3. Na swoim prawdziwym koncie Premium sprawdź, czy słychać dźwięk, czy gra cały utwór i czy w tym momencie milknie muzyka na telefonie (P3).
