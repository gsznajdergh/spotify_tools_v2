# F03 · Playlista i lista utworów niedostępnych
**Status:** zbudowana 25.11.2026 · **Priorytet:** MVP-1 · **Złożoność:** średnia → poziom Średni — dwa ekrany z danych wczytanych w F02, bez nowego połączenia i bez zapisu
**Zależy od:** F02 · **Źródło:** brief (Ekrany 2–3), W1, W2, prototyp E2 i E3, A2, A7, A8, DEC-1, DEC-5, `docs/plan.md` sekcja 10 P4 (atrybucja, zgoda właściciela 25.11.2026)

## Do przeczytania
AGENTS.md · docs/specyfikacja.md: sekcja 2 (W1, W2), sekcja 5 (E2, E3, główna ścieżka), sekcja 6 (Pozycja na playliście, Duplikaty), sekcja 9 · design.md: sekcja 6 (Wiersz utworu — utwór niedostępny), sekcja 11 (atrybucja), sekcja 13 (Ścieżka nawigacji) · prototyp: #playlista/0, #niedostepne · docs/plan.md: część F03

## Cel
Użytkownik widzi, gdzie dokładnie są niedostępne utwory — na konkretnej playliście albo na jednej liście ze wszystkich playlist — i z obu miejsc przechodzi do wyboru zamiennika (W1).

## Zachowanie
1. Kliknięcie kafelka na E1 otwiera E2: ścieżka „Playlisty › [nazwa]”, utwory w kolejności ze Spotify: numer, tytuł, wykonawca, album, rok.
2. Niedostępne utwory według `design.md` (szary tekst, etykieta „Niedostępny”) z przyciskiem „Zamień” — tylko na playliście, którą można edytować (N5).
3. Przycisk „Utwory niedostępne” na E1 otwiera E3: ścieżka „Playlisty › Utwory niedostępne”, wszystkie niedostępne pozycje z playlist do edycji: tytuł, wykonawca, playlista, numer pozycji, w kolejności playlist z E1 i numerów pozycji.
4. „Zamień” na E2 oraz kliknięcie albo Enter na wierszu E3 otwierają E4 dla tej pozycji z informacją, z którego ekranu przyszedł użytkownik.
5. Atrybucja: w stopce każdego ekranu z metadanymi ze Spotify jest pełne logo Spotify (znak plus napis), o szerokości co najmniej 70 px, zielone tylko na czarnym albo białym tle, w pozostałych przypadkach jednobarwne. Ta karta zakłada wspólny element stopki dla E1, E2 i E3; E4 korzysta z niego od F05 (`docs/plan.md`, 2.12 i sekcja 10, P4).

## Dane
Czyta Playlistę i Pozycje wczytane w F02; niczego nie zmienia. Wystąpienia tego samego niedostępnego utworu na jednej playliście to jeden wiersz; na różnych playlistach — osobne wiersze (A7, DEC-20).

## Kryteria akceptacji
- F03-KA1 [test]: Gdy użytkownik otworzy „Poranek” z danych startowych, to pozycje 4, 12 i 20 są oznaczone jako niedostępne z „Zamień”, a pozostałe 22 są zwykłe.
- F03-KA2 [test]: Gdy użytkownik wejdzie adresem `#playlista/<id>` na playlistę, której nie może edytować, to E2 pokazuje „Playlista innej osoby — nie można jej sprawdzić” i nie pokazuje jej utworów (A2). *Przeredagowane 25.11.2026 za zgodą właściciela: cudzych playlist nie ma już na E1 (`docs/plan.md` 2.16), więc kryterium pilnuje jedynego wejścia, jakie zostało — wklejonego adresu.*
- F03-KA3 [test]: Gdy użytkownik kliknie „Zamień” na pozycji 12, to trafia na E4 ze ścieżką „Playlisty › Poranek › Wybierz zamiennik”.
- F03-KA4 [test]: Gdy dane startowe mają 12 niedostępnych pozycji na playlistach, to E3 pokazuje 11 wierszy, a utwór stojący dwa razy na Podróżach ma jeden wiersz z dopiskiem „2 wystąpienia (pozycje 15 i 25)” (A7, DEC-20).
- F03-KA5 [test]: Gdy nie ma niedostępnych utworów, to E3 pokazuje „Nie masz niedostępnych utworów. Wszystkie utwory na Twoich playlistach działają.” i „Wróć do playlist”.
- F03-KA6 [test]: Gdy użytkownik wybierze wiersz E3 klawiszem Enter, to otwiera się E4 dla tej pozycji ze ścieżką „Playlisty › Utwory niedostępne › Wybierz zamiennik”.
- F03-KA7 [test]: Gdy playlista jest pusta, to E2 pokazuje „Ta playlista jest pusta.”
- F03-KA8 [test]: Gdy E1, E2 albo E3 pokazuje metadane ze Spotify, to w stopce ekranu jest pełne logo Spotify (znak plus napis) o zadeklarowanej szerokości co najmniej 70 px (atrybucja — `docs/plan.md`, 2.12 i P4). *E1 dopisany 25.11.2026 za zgodą właściciela: nazwy playlist i liczby utworów to też dane ze Spotify.*

## Przypadki brzegowe i błędy
- Plik lokalny na Skupieniu (pozycja 13): zwykły wiersz bez „Zamień”, nie ma go na E3 (A8).
- Każdy poziom ścieżki nawigacji poza bieżącym jest klikalny; ścieżka zostaje widoczna przy przewijaniu (W2).
- Niedostępność rozpoznawalna nie tylko kolorem: etykieta i przycisk (sekcja 9).
- Długa playlista (kilkaset utworów): przewijanie bez utraty ścieżki nawigacji. Sposób wyświetlania: wszystkie wiersze rysowane od razu, bez stronicowania i bez wirtualizacji — decyzja właściciela z 25.11.2026 (`docs/plan.md`, D23f).

## Ochrona danych
Poziom P0, funkcja nie dotyka danych osobowych poza treścią konta użytkownika. Testy na danych startowych z F00.

## Poza zakresem tej karty
Ekran E4 i wyszukiwanie wersji (F05), zapis (F06), „Zamień wszędzie” (Później).

## Jak sprawdzić ręcznie
1. W trybie atrapy otwórz Poranek i sprawdź, czy pozycje 4, 12 i 20 mają „Zamień”.
2. Otwórz „Utwory niedostępne”, policz wiersze (11) i znajdź wiersz Podróży z dopiskiem „2 wystąpienia”.
3. Przejdź klawiszem Tab do wiersza E3, naciśnij Enter i sprawdź ścieżkę nawigacji na E4.
4. Kliknij „Playlisty” w ścieżce i sprawdź, czy wracasz na E1.
5. Sprawdź, czy w stopce E2 i E3 jest logo Spotify i czy jest czytelne na ciemnym tle.
