# F02 · Playlisty i licznik niedostępnych
**Status:** do zrobienia · **Priorytet:** MVP-1 · **Złożoność:** wysoka → poziom Wysoki — pierwszy odczyt z API w pełnej skali: stronicowanie, limity zapytań, wykrywanie dostępności i wiele przypadków brzegowych
**Zależy od:** F01 · **Źródło:** brief (Ekran 1), prototyp E1, A2, A6, A8, R1, R4

## Do przeczytania
AGENTS.md · docs/specyfikacja.md: sekcja 5 (E1), sekcja 6 (Playlista, Pozycja, Utwór, Licznik), sekcja 8 (decyzje Fazy A nr 2 i 5), sekcja 12 (R1, R4) · design.md: sekcja 6 (Karta, Skeleton), sekcja 13 (Przycisk z licznikiem, Postęp wczytywania, Komunikat w treści, Ścieżka nawigacji) · prototyp: #playlisty · docs/plan.md: część F02

## Cel
Po zalogowaniu użytkownik widzi wszystkie swoje playlisty i jedną liczbę: ile niedostępnych utworów jest na playlistach, które może poprawić.

## Zachowanie
1. Po zalogowaniu aplikacja wczytuje wszystkie playlisty użytkownika, które może edytować (własne — prywatne i publiczne — oraz współtworzone), i ich utwory, ze wskaźnikiem postępu „Sprawdzono 12 z 40 playlist” (A6). Brzmienie z 25.11.2026: wcześniej punkt obejmował też playlisty obserwowane (A2, `docs/plan.md` 2.16).
2. Potem E1: ścieżka nawigacji „Playlisty”, siatka kafelków (okładka, nazwa, liczba utworów) i przycisk „Utwory niedostępne” z licznikiem. Okładka to grafika playlisty ze Spotify (pole `images` z `GET /me/playlists`), pokazywana bez przycinania i bez nakładek, kwadrat 1:1 według `design.md` sekcja 6 i sekcja 11. Dopisane 28.11.2026 za zgodą właściciela (DEC-22): wcześniej punkt wymieniał tylko nazwę i liczbę utworów, a kafelek pokazywał zastępczy znak. Pod liczbą utworów kafelek pokazuje liczbę niedostępnych utworów tej playlisty, gdy jest ich co najmniej jeden (DEC-23); liczona jest tą samą regułą, co licznik na pasku akcji (A2, A8), więc kafelki sumują się do niego.
3. Przycisk „Odśwież” na E1 wczytuje wszystko ponownie (A6).
4. Sposób wykrywania niedostępności ustala Faza A (R1); karta nie zgaduje go na własną rękę.
5. Pod przyciskiem „Utwory niedostępne”, w osobnym wierszu pod paskiem akcji E1, stoi przełącznik „Tylko playlisty z niedostępnymi utworami”, domyślnie zaznaczony. Zaznaczony zostawia w siatce tylko playlisty (i Polubione) z co najmniej jednym niedostępnym utworem; odznaczony pokazuje wszystkie. Przełączenie nie wczytuje niczego ponownie, a licznik na przycisku się nie zmienia. Stan przełącznika żyje tylko w pamięci strony: po przeładowaniu i po wylogowaniu wraca do zaznaczonego. Dopisane 28.11.2026 na prośbę właściciela.

## Dane
Czyta Playlistę (identyfikator, nazwa, liczba utworów, możliwa edycja, wersja, rodzaj), Pozycję na playliście i Utwór (dostępny). Licznik = liczba Pozycji z utworem niedostępnym na playlistach z „możliwa edycja = tak”, bez plików lokalnych i odcinków podcastów (A2, A8); wyliczany, nie zapisywany. Aplikacja czyta tylko dane zalogowanego konta.

## Kryteria akceptacji
- F02-KA1 [test]: Gdy konto ma dane startowe z F00, to licznik pokazuje 12 (11 pozycji jak w prototypie i powtórzony utwór na Podróżach; bez playlisty cudzej i bez pliku lokalnego). Po F09 licznik obejmuje też Polubione utwory i ten test oczekuje 14 (F09-KA1).
- F02-KA2 [test]: Gdy playlista ma 501 utworów, to aplikacja wczytuje wszystkie 501 (stronicowanie), a niedostępny utwór na pozycji 501 jest liczony.
- F02-KA3 [test]: Gdy konto nie ma playlist, to E1 pokazuje „Nie masz jeszcze playlist.” i licznik 0.
- F02-KA4 [test]: Gdy Spotify odpowie „za dużo zapytań”, to aplikacja czeka wskazany czas i kontynuuje; po 3 nieudanych próbach dla tej samej playlisty pokazuje komunikat z przyciskiem „Spróbuj ponownie”, a playlisty już wczytane zostają.
- F02-KA5 [ręcznie]: Gdy właściciel otworzy E1 na swoim koncie, to liczba playlist zgadza się z aplikacją Spotify.
- F02-KA6 [test]: Gdy playlista ma okładkę, to jej kafelek pokazuje tę grafikę; gdy playlisty nie ma okładki, to kafelek pokazuje zastępczy znak i siatka zostaje równa (DEC-22).
- F02-KA8 [test]: Gdy przełącznik „Tylko playlisty z niedostępnymi utworami” jest zaznaczony (domyślnie), to siatka pokazuje tylko playlisty z niedostępnymi utworami i ich liczby nadal sumują się do licznika; gdy jest odznaczony, to siatka pokazuje wszystkie playlisty.
- F02-KA7 [test]: Gdy playlista ma niedostępne utwory, to jej kafelek pokazuje ich liczbę pod liczbą utworów, a liczby ze wszystkich kafelków sumują się do licznika na pasku akcji; playlista bez niedostępnych utworów nie pokazuje tego wiersza (DEC-23).

## Przypadki brzegowe i błędy
- Brak połączenia: komunikat z sekcji 9 z „Spróbuj ponownie”; nic nie jest zapisywane.
- Playlista bez utworów: kafelek „0 utworów”, nie podnosi licznika.
- Playlista bez okładki (pusta albo świeżo utworzona — Spotify nie zwraca wtedy grafiki): kafelek pokazuje zastępczy znak, siatka zostaje równa.
- Playlista bez niedostępnych utworów: kafelek nie pokazuje drugiego wiersza opisu, zostaje sama liczba utworów.
- Playlista, której utworów nie udało się wczytać: kafelek nie pokazuje liczby niedostępnych, bo jej nie znamy — nie wpisujemy zera.
- Pliki lokalne i odcinki podcastów: nie liczą się do licznika (A8).
- „Odśwież” w trakcie wczytywania jest nieaktywny; drugie kliknięcie nie uruchamia drugiego wczytywania.
- Przełącznik zaznaczony, a żadna playlista nie ma niedostępnych utworów: komunikat „Żadna playlista nie ma niedostępnych utworów.”, przełącznik zostaje, żeby dało się pokazać wszystkie.
- Przełącznik zaznaczony w trakcie wczytywania albo przy playliście, której nie udało się odczytać: takie kafelki zostają (skeleton albo kafelek bez liczby), bo nie wiemy, ile mają niedostępnych.
- Konto bez playlist: przełącznika nie ma, zostaje „Nie masz jeszcze playlist.” (F02-KA3).
- Długie nazwy playlist: skracane z wielokropkiem, pełna nazwa w podpowiedzi.

## Ochrona danych
Poziom P0. Nazwy playlist i utworów nie trafiają do logów ani komunikatów błędów. Testy na danych startowych z F00.

## Poza zakresem tej karty
Ekran playlisty i lista niedostępnych (F03), Polubione utwory (F09), automatyczne sprawdzanie i powiadomienia (Później).

## Jak sprawdzić ręcznie
1. W trybie atrapy zaloguj się jako Użytkownik A: licznik powinien pokazać 12, a w trakcie wczytywania widać postęp.
2. Kliknij „Odśwież” i sprawdź, czy postęp pojawia się ponownie, a licznik się nie zmienia.
3. Sprawdź, że przełącznik „Tylko playlisty z niedostępnymi utworami” jest zaznaczony. Odznacz go: pojawiają się też playlisty bez niedostępnych utworów; zaznacz ponownie: znikają. Licznik przez cały czas ten sam.
4. Na swoim prawdziwym koncie porównaj liczbę playlist z aplikacją Spotify.
