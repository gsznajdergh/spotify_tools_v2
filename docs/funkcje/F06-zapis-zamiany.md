# F06 · Zapis zamiany na playliście
**Status:** do zrobienia · **Priorytet:** MVP-1 · **Złożoność:** wysoka → poziom Wysoki — pierwszy zapis do prawdziwych danych użytkownika w zewnętrznej usłudze: pozycja, zmiana playlisty w międzyczasie, błędy
**Zależy od:** F05 · **Źródło:** brief (Ekran 4: Zapisz, licznik −1; założenie o technologii), W1, DEC-1, DEC-3, N1, N2, N3, N4, N5, A4, A5, A7, A11

## Do przeczytania
AGENTS.md · docs/specyfikacja.md: sekcja 5 (główna ścieżka), sekcja 6 (Usuwanie, Duplikaty), sekcja 7 (N1–N5, bramka prawdziwych danych), sekcja 8 (decyzja Fazy A nr 4), sekcja 11 (A4, A5, A7, A11) · design.md: sekcja 6 (Toast), sekcja 13 (Błąd zapisu) · prototyp: #zamiennik/0-3 · docs/plan.md: część F06

## Cel
Po kliknięciu „Zapisz” wybrana wersja stoi na prawdziwej playliście na miejscu niedostępnej, a licznik maleje o 1 — to sprawdza główne założenie z briefu.

## Zachowanie
1. Na E4 z wybraną wersją użytkownik klika „Zapisz” → przycisk „Zapisywanie…” nieaktywny.
2. Przed zapisem aplikacja sprawdza, że playlistę można edytować (N5) i że nie zmieniła się od wczytania (A5).
3. Zamiana to wstawienie wybranego utworu na pozycje niedostępnego i usunięcie niedostępnego, zawsze w kolejności dodaj → usuń (N2, DEC-20; sposób z Fazy A: `docs/plan.md`, 2.4).
4. Po potwierdzeniu przez Spotify: powrót na ekran, z którego przyszedł użytkownik (E2 albo E3), komunikat „Zapisano. Utwór został zastąpiony.”, licznik −1, nowy utwór na tej samej pozycji.
5. „Anuluj” wraca bez zmian (N1).

## Dane
Zmienia jedną Pozycję na playliście: utwór niedostępny → wybrany. Numer pozycji i pozostałe pozycje bez zmian (N2); data dodania jest bieżąca (A11). Wystąpienia tego samego utworu na tej playliście są zmieniane razem; na innych playlistach — nie (A7, DEC-20). Zapis tylko na playliście z „możliwa edycja = tak” zalogowanego konta.

## Kryteria akceptacji
- F06-KA1 [test]: Gdy użytkownik zamieni pozycję 12 na „Poranku”, to na atrapie pozycja 12 zawiera wybraną wersję, liczba utworów to nadal 25, a pozostałe pozycje są bez zmian; to samo dla pozycji pierwszej i ostatniej. Dla pozycji 15 na Podróżach wybrana wersja stoi i na 15, i na 25, liczba utworów to nadal 25, a pozostałe pozycje są bez zmian (N2, DEC-20).
- F06-KA2 [test]: Gdy zamiana się uda, to licznik spada z 12 do 11, a wiersz znika z E3 (N4).
- F06-KA3 [test]: Gdy Spotify **odrzuci dodanie** wybranej wersji, to użytkownik widzi „Nie udało się zapisać zmiany. Playlista jest bez zmian. Spróbuj ponownie.”, wybór na E4 zostaje, licznik się nie zmienia, aplikacja nie ponawia sama (A4).
- F06-KA4 [test]: Gdy playlista zmieniła się w Spotify od wczytania, to aplikacja niczego nie zapisuje, wczytuje playlistę ponownie i pokazuje „Playlista zmieniła się w międzyczasie. Sprawdź, czy utwór nadal stoi na tej pozycji.” (A5).
- F06-KA5 [test]: Gdy użytkownik kliknie „Zapisz” dwa razy szybko, to powstaje jedna zamiana.
- F06-KA6 [ręcznie]: Gdy właściciel zamieni utwór na kopii playlisty na swoim koncie, to w aplikacji Spotify nowa wersja stoi na zapamiętanej pozycji, a stara zniknęła.
- F06-KA7 [test]: Gdy zapis na cudzej playliście zostanie wywołany z pominięciem interfejsu, to aplikacja blokuje go przed wysłaniem do Spotify (N5).
- F06-KA8 [test]: Gdy użytkownik przejdzie E1 → E2 → E4, wybierze wersję i kliknie „Anuluj” albo poziom ścieżki nawigacji, to atrapa nie dostaje żadnej operacji zapisu (N1).
- F06-KA9 [test]: Gdy atrapa sieci zarejestruje wywołania w trakcie całej głównej ścieżki z zapisem, to wszystkie idą do Spotify, a token nie pojawia się w adresie strony ani w logach konsoli (N3).
- F06-KA10 [test]: Gdy użytkownik zamieni powtórzony utwór na Podróżach, to licznik spada z 12 do 10, a z E3 znika jeden wiersz (N4, DEC-20).
- F06-KA11 [test]: Gdy Spotify **przyjmie dodanie** wybranej wersji, ale zamiana nie dojdzie do końca, to użytkownik widzi „Nowa wersja została dodana, ale nie udało się usunąć starej. Na playliście stoją teraz obie — sprawdź pozycję [n] w Spotify i spróbuj ponownie.”, licznik się nie zmienia, a aplikacja nie wysyła nic więcej (A4; wzór komunikatu z A18). Dotyczy to zarówno odrzuconego usunięcia, jak i porażki w połowie dodawania przy powtórzonym utworze — wspólne jest to, że na playliście coś już stoi.
  - Numery w komunikacie to pozycje, na których nowa wersja **stoi w chwili komunikatu**, nie te sprzed zapisu: dopóki stary utwór nie zostanie usunięty, lista jest dłuższa, więc wersja wstawiona wcześniej stoi dalej. Przy powtórzonym utworze z pozycji 15 i 25 komunikat mówi „sprawdź pozycje 15 i 26” (DEC-20). Jedna pozycja: „pozycję [n]”; więcej: „pozycje [n], [m] i [k]”.
  - Dopisane 26.11.2026 za zgodą właściciela po weryfikacji Fazy C (znalezisko Z1): kolejność dodaj→usuń (DEC-20, `docs/plan.md` 2.4) daje trzeci stan, którego karta wcześniej nie opisywała, a komunikat z F06-KA3 mówił o nim nieprawdę. Wariant mnogi numerów i porażka w połowie dodawania dopisane 28.11.2026 za zgodą właściciela po drugiej turze weryfikacji (znaleziska Z10 i Z13).

## Przypadki brzegowe i błędy
- Sesja wygasła w trakcie zapisu: zachowanie z F01-KA5; wybór nie jest wysyłany bez ponownego „Zapisz”.
- Brak połączenia: komunikat z sekcji 9; licznik bez zmian.
- „Za dużo zapytań” przy zapisie: traktowane jak błąd zapisu (A4), bez automatycznego ponowienia. Który to błąd zapisu, zależy od tego, czy nowa wersja już stoi na playliście: odmowa przed dodaniem → komunikat z F06-KA3 („playlista jest bez zmian”), odmowa po dodaniu → komunikat z F06-KA11. Zdanie „playlista zostaje bez zmian” bez tego rozróżnienia było nieprawdziwe — poprawione 28.11.2026 za zgodą właściciela (znalezisko Z13).
- Sukces pokazywany wyłącznie po potwierdzeniu przez Spotify (A4).
- Zapis wywołany z pominięciem interfejsu na playliście, której nie można edytować: „Tej playlisty nie można edytować.” (N5, F06-KA7).
- Utworu nie ma już na wskazanej pozycji we wczytanych danych: „Nie ma czego zamienić na tej pozycji.”
- Wejście adresem na E4 cudzej playlisty: „Playlista innej osoby — nie można jej zmienić” — wariant tekstu z A2 dla tego ekranu; na E4 nie ma wtedy „Zapisz” (N5).

Trzy teksty wyżej dopisane 26.11.2026 za zgodą właściciela po weryfikacji Fazy C (znalezisko Z3): powstały w kodzie w sesji F06, a `design.md` sekcja 13 wymaga, by teksty komunikatów mieszkały w kartach.

## Ochrona danych
Poziom P0, bramka prawdziwych danych z sekcji 7 przed pierwszą zamianą na prawdziwym koncie. Testy na atrapie; prawdziwe sprawdzenie robi właściciel sam, na kopii playlisty (zadanie 6 w sekcji 13). Karta zawsze przechodzi weryfikację Fazy C (DEC-5).

## Poza zakresem tej karty
Polubione utwory (F09), cofnięcie zamiany i „Zamień wszędzie” (Później).

## Jak sprawdzić ręcznie
1. W trybie atrapy zapamiętaj licznik (12), zamień pozycję 12 na Poranku i sprawdź komunikat i licznik (11).
2. Otwórz Poranek: na pozycji 12 jest wybrana wersja, liczba utworów to 25.
3. Po weryfikacji Fazy C i bramce danych: zrób kopię playlisty w Spotify, zamień jeden utwór i sprawdź pozycję w aplikacji Spotify.
