# F05 · Wyszukiwanie zamienników
**Status:** do zrobienia · **Priorytet:** MVP-1 · **Złożoność:** wysoka → poziom Wysoki — nowe zapytania do Spotify i reguła dopasowania z trybem awaryjnym, z wieloma przypadkami brzegowymi
**Zależy od:** F03 · **Źródło:** brief (Ekran 4), prototyp E4, A1, A3, A13, DEC-8, R4, R5, `docs/plan.md` sekcja 10 P4 (atrybucja, zgoda właściciela 25.11.2026)

## Do przeczytania
AGENTS.md · docs/specyfikacja.md: sekcja 6 (Utwór, Propozycja zamiennika), sekcja 8 (decyzja Fazy A nr 3), sekcja 11 (A1, A3, A13), sekcja 12 (R4, R5) · design.md: sekcja 6 (Wiersz utworu), sekcja 11 (atrybucja), sekcja 13 (Komunikat w treści — ostrzeżenie) · prototyp: #zamiennik/0-3 · docs/plan.md: część F05

## Cel
Użytkownik widzi do 5 dostępnych wersji niedostępnego utworu i może świadomie wybrać jedną, porównując album i rok.

## Zachowanie
1. E4 pokazuje ścieżkę nawigacji i nagłówek „Zastępujesz: [tytuł] — [wykonawca] (playlista: [nazwa], pozycja [n])”.
2. Aplikacja szuka dostępnych utworów o tym samym tytule i tym samym wykonawcy (A3) i pokazuje najwyżej 5, od najnowszego roku wydania (A1, DEC-8): tytuł, wykonawca, album, rok (A13).
3. Gdy takich nie ma: ten sam tytuł, inni wykonawcy, z ostrzeżeniem „Nie znaleźliśmy innych wersji tego wykonawcy. Pokazujemy dostępne utwory o tym samym tytule innych wykonawców.”
4. Użytkownik wybiera jeden wiersz (kliknięcie albo klawiatura); żaden nie jest zaznaczony domyślnie (A1). Wybrany wiersz ma zieloną ramkę i napis „✓ Wybrano”; wybór innego przenosi ramkę (prototyp v5, zmiana z 28.11.2026 przy karcie F07, plan D38f). „Zapisz” jest nieaktywny bez wyboru, z podpowiedzią „Wybierz jedną wersję, aby zapisać.”
5. „Anuluj” i ścieżka nawigacji wracają do ekranu, z którego przyszedł użytkownik, bez zmian.
6. Atrybucja: w stopce E4 jest logo Spotify ze wspólnego elementu z F03. Link „PLAY ON SPOTIFY” przy każdej wersji usunięty 28.11.2026 decyzją właściciela (plan D37f) — z tym linkiem zniknął też jedyny angielski napis w interfejsie, więc wyjątek od A9 nie jest już potrzebny.

## Dane
Czyta Utwór (niedostępny) i wyniki wyszukiwania; tworzy w pamięci Propozycje zamiennika z trybem dopasowania „ten sam wykonawca” / „inny wykonawca”. Nic nie zapisuje. Tylko utwory dostępne w kraju konta (A1).

## Kryteria akceptacji
- F05-KA1 [test]: Gdy dla utworu jest 7 dostępnych wersji tego samego wykonawcy, to E4 pokazuje 5, od najnowszego roku (A1).
- F05-KA2 [test]: Gdy nie ma wersji tego samego wykonawcy, a są 3 o tym samym tytule innych wykonawców, to E4 pokazuje te 3 i komunikat o innych wykonawcach.
- F05-KA3 [test]: Gdy wśród wyników jest sam niedostępny utwór albo inna niedostępna wersja, to nie trafia na listę.
- F05-KA4 [test]: Gdy tytuł niedostępnego to „Ostatni deszcz - Remastered 2011”, to wersja „Ostatni deszcz (Live)” tego wykonawcy jest dopasowana, a „Ostatni deszczyk” nie (A3).
- F05-KA5 [test]: Gdy nie ma żadnej wersji, to E4 pokazuje „Nie znaleźliśmy dostępnych wersji tego utworu.”, „Zapisz” jest niedostępny, a „Wróć” prowadzi do ekranu, z którego przyszedł użytkownik.
- F05-KA6 [test]: Gdy E4 pokazuje wersje, to w stopce E4 jest logo Spotify, a wiersze nie mają linku „PLAY ON SPOTIFY” (zmienione 28.11.2026, plan D37f; wcześniej kryterium wymagało linku w każdym wierszu).

## Przypadki brzegowe i błędy
- Kilku wykonawców: za tego samego uznajemy, gdy zgadza się pierwszy wykonawca (A3).
- Wielkość liter i dopiski po „ - ” oraz w nawiasach nie wpływają na dopasowanie (A3).
- Wersja bez roku wydania: na końcu listy.
- Wyszukiwanie zwraca wyniki stronami (R4): aplikacja pobiera tyle stron, ile trzeba do 5 dostępnych wersji, w granicach ustalonych w Fazie A.
- „Za dużo zapytań”: jak w F02-KA4. Inny błąd wyszukiwania: „Nie udało się wyszukać wersji. Spróbuj ponownie.” z przyciskiem „Spróbuj ponownie”; nic nie jest zapisywane.
- Przy dopasowaniu bez wykonawcy album, rok i wykonawca są wyraźnie widoczne, bo łatwo o inny utwór o tym samym tytule (R5).

## Ochrona danych
Poziom P0. Zapytania wyszukiwania zawierają tylko tytuł i wykonawcę utworu; nie trafiają do logów. Testy na atrapie z F00 i przypadkach dopisanych w testach.

## Poza zakresem tej karty
Zapis wybranej wersji (F06), odsłuch (F07), informacja dla Polubionych (F09).

## Jak sprawdzić ręcznie
1. W trybie atrapy otwórz Poranek, kliknij „Zamień” na pozycji 12 i sprawdź, czy wersje są ułożone od najnowszego roku.
2. Otwórz E4 dla Treningu, pozycja 7, i sprawdź komunikat o innych wykonawcach.
3. Sprawdź, czy „Zapisz” jest nieaktywny przed wyborem i aktywny po wyborze wersji.
4. Kliknij „Anuluj” i sprawdź, czy wracasz na Poranek.
5. Kliknij w jeden wiersz, potem w drugi: zielona ramka i „✓ Wybrano” przechodzą na drugi.
