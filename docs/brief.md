# Brief prototypu: Spotify tools

## 1. Problem
Osoba, która ma na playlistach w Spotify około 500 utworów, widzi mniej więcej raz w miesiącu, że jeden z nich nagle przestaje być dostępny. Taki utwór jest na playliście szary i nie da się go odsłuchać. Spotify usuwa go, a w jego miejsce pojawiają się inne wersje tego utworu. Przy kilkudziesięciu playlistach i kilkuset utworach w każdej trudno nad tym zapanować.

## 2. Użytkownik
Właściciel konta w publicznej aplikacji Spotify, który chce „posprzątać” swoje playlisty. Robi to wtedy, kiedy ma na to ochotę. Prototyp pokazuje tylko ten punkt widzenia.

## 3. Wartość
Użytkownik zyskuje porządek w playlistach: nieistniejące utwory zastępuje innymi wersjami tych samych utworów.

## 4. Zakres
Prototyp pokazuje jedną ścieżkę użytkownika w przeglądarce internetowej na komputerze.

**Ekran 1 · Playlisty:** lista pięciu playlist oraz przycisk „Utwory niedostępne” z licznikiem. Licznik sumuje niedostępne utwory ze wszystkich playlist.
**Ekran 2 · Playlista:** po wejściu w playlistę widać 25 utworów. Na każdej playliście do 3 utworów jest oznaczonych jako niedostępne (szare).
**Ekran 3 · Utwory niedostępne:** lista nieistniejących utworów ze wszystkich playlist. Użytkownik wybiera jeden.
**Ekran 4 · Zamiennik:** lista maksymalnie 5 dostępnych utworów o tym samym tytule i tym samym wykonawcy, odróżnionych nazwą albumu i rokiem wydania. Jeśli takich nie ma, warunek na wykonawcę jest pomijany. Każdy utwór można odsłuchać przed wyborem (w prototypie odsłuch jest symulacją: pokazuje stan „odtwarzanie” bez dźwięku). Po wybraniu utworu i kliknięciu „Zapisz” nieistniejący utwór znika z playlisty, w której był, a na jego miejscu pojawia się wybrany. Licznik na przycisku „Utwory niedostępne” zmniejsza się o 1.

**Dane w prototypie:** utwór: tytuł, wykonawca, album, rok wydania, stan (dostępny lub niedostępny, niedostępny wyświetlany na szaro). Playlista zawiera 25 utworów w stałej kolejności. Fikcyjne utwory mają te same pola.

**Poza prototypem:** logowanie i połączenie z kontem Spotify, prawdziwe wyszukiwanie zamienników, prawdziwy odsłuch z dźwiękiem, zapisywanie zmian na prawdziwych playlistach i między sesjami, wersja na telefon, pełna skala playlist (kilkadziesiąt playlist po kilkaset utworów).

## 5. Co testujemy
**Założenie o użyteczności:** Jeśli po podmianie utwory licznik sie nie zmniejszy lub niejstniejący utwór nie zostanie zastąpiony jego nowszą wersją - wówczas aplikacja nie działa poprawnie 
**Założenie o technologii:** plik HTML pokaże całą ścieżkę na danych fikcyjnych, bez serwera. Przed testem użytkownik zapamiętuje liczbę niedostępnych utworów oraz pozycję jednego niedostępnego utworu na konkretnej playliście. Nie potwierdzi się, jeśli po zastąpieniu licznik nie zmniejszy się o 1 albo po wejściu na zapamiętaną playlistę nieistniejący utwór nadal tam jest, albo nowy utwór nie stoi na jego miejscu.
