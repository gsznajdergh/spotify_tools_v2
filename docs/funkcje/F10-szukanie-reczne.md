# F10 · Wyszukaj inny utwór samodzielnie
**Status:** zbudowana 28.11.2026 · **Priorytet:** MVP-2 · **Złożoność:** średnia → nowe zapytania do wyszukiwania Spotify i nowy stan na E4, bez nowych uprawnień i bez nowej drogi zapisu
**Zależy od:** F05, F06, F07 · **Źródło:** prośba właściciela z 28.11.2026; `prototyp/prototyp_v5.html` (sekcja „Wyszukaj inny utwór samodzielnie” na E4); `docs/plan.md` sekcja 7 („Później”)

## Do przeczytania
AGENTS.md · design.md: sekcja 6 (Wyszukiwarka), sekcja 13 (Wiersz wersji, Komunikat w treści) · prototyp: `prototyp_v5.html` (`findSection`, `freeSearch`, `findInput`, `runFind`) · karty F05, F06, F07

## Cel
Gdy na liście wersji nie ma tej właściwej (albo nie ma żadnej), użytkownik sam wyszukuje utwór po wykonawcy i tytule i zastępuje nim niedostępny.

## Zachowanie
1. Na E4 pod listą wersji (i pod komunikatem, gdy wersji nie ma albo ich szukanie się nie udało) stoi sekcja „Wyszukaj inny utwór samodzielnie” z opisem „Nie ma tu właściwej wersji? Wpisz wykonawcę, tytuł albo oba — pokażemy do 5 najnowszych dostępnych utworów.” i dwoma polami: „Wykonawca” (np. Dawid Podsiadło) i „Tytuł” (np. Małomiasteczkowy) — wygląd wyszukiwarki z design.md sekcja 6.
2. Wystarczy jedno pole, od 2 znaków. Wyszukiwanie rusza samo 0,5 s po ostatnim znaku albo od razu po Enterze; w trakcie: „Szukamy utworów…”. Gdy w obu polach jest mniej niż 2 znaki, wyniki znikają.
3. Najpierw dokładne zapytanie z filtrami pól (`track:"…" artist:"…"`); gdy nic nie zwróci — zwykłe wyszukiwanie słów i dopisek „Brak dokładnych dopasowań — pokazujemy najbliższe wyniki wyszukiwania.” Z najwyżej 30 trafień (3 strony po 10) pokazujemy do 5 dostępnych utworów od najnowszego roku. Pomijamy sam niedostępny utwór i wersje, które już stoją na liście wyżej. Brak wyników: „Nie znaleźliśmy dostępnych utworów dla tych danych. Spróbuj wpisać inaczej.”
4. Wiersz wyniku wygląda i działa jak wiersz wersji (F05, F07): ▶ | tytuł nad wykonawcą | album | rok | stan; kliknięcie w wiersz wybiera, ▶ odsłuchuje. Wybór jest jeden dla wersji i wyników razem; „Zapisz” zapisuje zaznaczony utwór tą samą drogą co wersję (F06, w Polubionych F09).
5. Gdy wersji nie ma, „Zapisz” pojawia się, kiedy wyszukiwanie ręczne da wyniki; do tego czasu zostaje „Wróć” (F05-KA5).
6. Nowe wyniki albo wyczyszczenie pól zdejmują wybór i odsłuch utworu, którego już nie widać.
7. To samo zapytanie drugi raz nie idzie do Spotify; wynik starszego zapytania, który przyjdzie po nowszym, jest pomijany.

## Dane
Czyta wyniki `GET /search?type=track` z `market` konta (D3), `limit=10` (D5), najwyżej 3 strony na zapytanie, najwyżej 2 zapytania na jedno wyszukiwanie. Nic nie zapisuje; zapis to F06/F09.

## Kryteria akceptacji
- F10-KA1 [test]: Gdy użytkownik wpisze samego wykonawcę (albo wykonawcę i tytuł), to widzi do 5 dostępnych utworów od najnowszego roku, bez niedostępnego utworu i bez wersji z listy wyżej; poniżej 2 znaków nic nie idzie do Spotify; jedno wyszukiwanie to najwyżej 6 zapytań.
- F10-KA2 [test]: Gdy dokładne zapytanie nic nie da (np. brak polskich znaków), to aplikacja szuka zwykłymi słowami i pokazuje dopisek o wynikach przybliżonych.
- F10-KA3 [test]: Gdy użytkownik otworzy E4, to pod listą wersji jest sekcja z nagłówkiem, polami „Wykonawca” i „Tytuł” i rolą wyszukiwarki; w trakcie widać „Szukamy utworów…”, a wyniki mają ▶, album i rok.
- F10-KA4 [test]: Gdy użytkownik kliknie wiersz wyniku i „Zapisz”, to wybrany utwór staje na pozycji niedostępnego (N2); ▶ przy wyniku odtwarza go z paskiem odtwarzacza; samo szukanie i odsłuch niczego nie zapisują (N1).
- F10-KA5 [test]: Gdy użytkownik skróci wpis poniżej 2 znaków, to wyniki znikają, a „Zapisz” jest nieaktywny.
- F10-KA6 [test]: Gdy wyszukiwanie się nie uda, to sekcja pokazuje komunikat (przy braku sieci — z sekcji 9 specyfikacji) z „Spróbuj ponownie”, które powtarza to samo wyszukiwanie.
- F10-KA7 [test]: Gdy dla utworu nie ma żadnej wersji, to sekcja i tak jest na ekranie, a „Zapisz” pojawia się dopiero przy wynikach.
- F10-KA8 [ręcznie]: Gdy właściciel na swoim koncie wpisze wykonawcę i tytuł utworu spoza listy wersji, to widzi ten utwór w wynikach i może nim zastąpić niedostępny.

## Przypadki brzegowe i błędy
- Cudzysłów w polu jest usuwany, bo zepsułby filtr pola w zapytaniu.
- Wynik wyszukiwania, który już jest na liście wersji, nie pojawia się drugi raz.
- W trakcie zapisu pola są nieaktywne.
- Wyjście z E4 w trakcie wyszukiwania: wynik jest pomijany.
- W atrapie Spotify (tryb deweloperski i testy) zapytanie bez `track:` przeszukuje wszystkie utwory atrapy po wykonawcy albo słowach, bez wielkości liter i polskich znaków.

## Ochrona danych
Poziom P0. Do Spotify idzie tylko to, co wpisał użytkownik. Bez nowych uprawnień. Wpisy nie trafiają do logów, adresu URL ani pamięci przeglądarki. Testy na atrapie.

## Poza zakresem tej karty
Wyszukiwanie ręczne poza E4, historia wyszukiwań, więcej niż 5 wyników.

## Jak sprawdzić ręcznie
1. W trybie atrapy otwórz „Ostatni deszcz” (Poranek, pozycja 4) i wpisz w „Wykonawca”: Jan Brzoza. Po chwili: 5 utworów od najnowszego.
2. Dopisz w „Tytuł”: Rozklad jazdy (bez „ł”) i naciśnij Enter: dopisek o wynikach przybliżonych.
3. Kliknij ▶ przy wyniku — gra, pasek na dole. Kliknij wiersz — „✓ Wybrano”, „Zapisz” aktywny. Zapisz — na Poranku na pozycji 4 stoi wybrany utwór.
4. Na prawdziwym koncie wyszukaj dowolny znany utwór (F10-KA8).
