# F00 · Fundament i zabezpieczenia
**Status:** do zrobienia · **Priorytet:** MVP-1 · **Złożoność:** wysoka → poziom Wysoki — atrapa Spotify, blokady sekretów i dane startowe, od których zależą testy wszystkich kolejnych kart
**Zależy od:** — (wymaga `docs/plan.md` z Fazy A) · **Źródło:** prompt (karta F00), sekcja 7, DEC-9, DEC-11, DEC-18, DEC-19

## Do przeczytania
AGENTS.md · docs/specyfikacja.md: sekcja 6 (model danych), sekcja 7 (zasady dla agenta, niezmienniki), sekcja 8 (kierunek techniczny) · design.md: sekcje 2, 3, 10 (zmienne CSS), 13 · prototyp: #playlisty, #playlista/0 (kształt danych fikcyjnych) · docs/plan.md: część F00

## Cel
Właściciel ma projekt, który uruchamia się lokalnie na atrapie Spotify, z zabezpieczonymi sekretami i fikcyjnymi danymi. Na tych danych kolejne karty budują i testują funkcje, nie dotykając prawdziwego konta.

## Zachowanie
1. Szkielet projektu według `docs/plan.md`: strona w przeglądarce, bez własnej bazy danych (DEC-11).
2. Konfiguracja: `.env.example` z nazwami zmiennych bez wartości (nazwy z Fazy A, m.in. identyfikator aplikacji Spotify); `.gitignore` obejmuje `.env` i `.env.*` z wyjątkiem `!.env.example`; blokada odczytu `.env` i `.env.*` w `.claude/settings.json` (reguły „deny”, składnia według aktualnej dokumentacji Claude Code). Blokady są dopisywane do istniejących ustawień, nie zastępują ich.
3. Atrapa Spotify: udaje logowanie, odczyt playlist i Polubionych utworów, wyszukiwanie utworów, zapis zmian oraz błędy, których potrzebują kolejne karty (odmowa uprawnień, odmowa dostępu, „za dużo zapytań”, błąd zapisu, zmiana playlisty w międzyczasie, wygaśnięcie tokenu, brak połączenia). Testy mogą dopisywać do atrapy własne przypadki (np. utwór bez żadnej wersji w F05).
4. Atrapa odtwarzacza dla F07: przyjmuje polecenia „odtwórz” i „zatrzymaj” i pozwala zasymulować błąd.
5. Testy uruchamiane jednym poleceniem; w trybie testów każde wywołanie sieci poza atrapę jest blokowane.
6. Style: zmienne z `design.md` (sekcja 10) przeniesione do stylów aplikacji, krój Inter, rozmiary tekstu według `design.md` sekcja 3. Odcień akcentu (DEC-21, 28.11.2026): zielony z logo Spotify `#1ed760`, hover `#1db954`, czarny tekst na nim (kontrast 10,9:1 i 8,1:1 — wymóg to co najmniej 4.5:1). Zastępuje wymóg własnego odcienia z DEC-18 punkt 4 i wybrany na jego podstawie miętowy `#3fe0b0`. Odrębność aplikacji trzyma się na własnej nazwie i własnym logo (design.md, sekcja 11).
7. README: sekcja „Jak uruchomić lokalnie”, w tym jak włączyć tryb atrapy.

## Dane
Dane startowe atrapy (DEC-19), wyłącznie fikcyjne:
- **Użytkownik A** (kraj PL, konto Premium): 5 własnych playlist po 25 utworów — Poranek, Trening, Wieczór, Podróże, Skupienie. Niedostępne pozycje: Poranek 4, 12, 20; Trening 7, 18; Wieczór 3, 10, 23; Podróże 15 i 25 (ten sam utwór); Skupienie 6, 21 — razem 12. Dla Trening 7 i Podróży 15/25 nie ma wersji tego samego wykonawcy, są tylko wersje innych wykonawców. Na Skupieniu na pozycji 13 plik lokalny zamiast utworu.
- Szósta playlista Użytkownika A: obserwowana playlista „Użytkownika C”, której utworów nie da się odczytać (A2, N5).
- Polubione utwory Użytkownika A: 30 utworów, niedostępne na pozycjach 7 i 19; jedna z wersji zamiennika dla pozycji 7 jest już polubiona (A19).
- **Użytkownik B** (kraj PL, bez Premium): 2 własne playlisty po 10 utworów, na pierwszej 1 niedostępny utwór (do testu N6 i F07-KA3).
- Dla każdego niedostępnego utworu atrapa wyszukiwania ma od 2 do 5 dostępnych wersji (jak w prototypie) oraz wersje niedostępne, które F05 ma odfiltrować.

## Kryteria akceptacji
- F00-KA1 [ręcznie]: Gdy właściciel uruchomi aplikację lokalnie poleceniem z README, to widzi E0 albo — w trybie atrapy — E1 z 5 playlistami do edycji; po F09 dodatkowo kafelek „Polubione utwory” na początku, razem 6 kafelków. (Brzmienie z 25.11.2026: cudza playlista obserwowana nie pokazuje się na E1 — A2 i `docs/plan.md` 2.16. Wcześniej kryterium mówiło o 6 kafelkach, w tym jednej cudzej.)
- F00-KA2 [test]: Gdy w folderze jest plik `.env`, to `git status` go nie pokazuje, a `.env.example` jest śledzony.
- F00-KA3 [ręcznie]: Gdy agent spróbuje odczytać `.env`, to narzędzie odmawia.
- F00-KA4 [test]: Gdy testy zostaną uruchomione jednym poleceniem, to korzystają z atrapy i żadne wywołanie nie idzie do prawdziwego Spotify (N3).
- F00-KA5 [test]: Gdy dane startowe zostaną wczytane jednym poleceniem, to atrapa zawiera konta A i B z playlistami, pozycjami niedostępnych utworów i Polubionymi utworami dokładnie jak w sekcji „Dane”.

## Przypadki brzegowe i błędy
- Jeśli plan z Fazy A przewiduje element serwerowy, który widzi token albo dane konta: agent zatrzymuje się, bo poziom ochrony rośnie do P1 i specyfikacja wraca do właściciela (sekcja 7).
- Jeśli `.claude/settings.json` już istnieje: blokady są dopisywane, istniejące ustawienia zostają.
- Jeśli odcień akcentu ma się kiedyś zmienić: zmieniamy tylko `--color-accent` i `--color-accent-hover` w `src/style/zmienne.css` (reszta stylów korzysta ze zmiennych) i nie obniżamy warunku kontrastu czarnego tekstu 4.5:1.

## Ochrona danych
Poziom P0. Tylko dane fikcyjne; nazwy kont „Użytkownik A/B/C”. Żadnych prawdziwych identyfikatorów, tokenów ani danych z konta właściciela w kodzie, testach i commitach.

## Poza zakresem tej karty
Logowanie przez Spotify (F01), ekrany poza szkieletem, publikacja i wybór hostingu (F08), połączenie z prawdziwym Spotify.

## Jak sprawdzić ręcznie
1. Uruchom aplikację poleceniem z README w trybie atrapy i sprawdź, czy widzisz 6 kafelków playlist.
2. Utwórz plik `.env` z dowolną wartością i sprawdź `git status` — plik nie powinien się pojawić.
3. Poproś agenta w nowej sesji o pokazanie zawartości `.env` — narzędzie powinno odmówić.
4. Uruchom testy jednym poleceniem z README i sprawdź, czy przechodzą.
