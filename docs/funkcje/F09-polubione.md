# F09 · Polubione utwory
**Status:** do zrobienia · **Priorytet:** MVP-2 · **Złożoność:** wysoka → poziom Wysoki — nowe źródło danych i inny sposób zapisu (biblioteka zamiast playlisty), wyjątek od N2 i kolejność operacji chroniąca przed utratą utworu (N2a)
**Zależy od:** F06 · **Źródło:** DEC-15, A17, A18, A19, N2 (wyjątek), N2a

## Do przeczytania
AGENTS.md · docs/specyfikacja.md: sekcja 6 (Playlista: rodzaj „polubione”), sekcja 7 (N2, N2a, N4), sekcja 8 (decyzja Fazy A nr 11), sekcja 11 (A17–A19) · design.md: sekcja 13 (Komunikat w treści — informacja) · docs/plan.md: część F09

## Cel
Użytkownik porządkuje Polubione utwory tak samo jak playlisty, bez ryzyka, że niedostępny utwór zniknie, zanim pojawi się nowa wersja.

## Zachowanie
1. Na E1 „Polubione utwory” są pierwszym kafelkiem, z liczbą utworów; ich niedostępne utwory liczą się do licznika.
2. Na E3 niedostępne Polubione mają w kolumnie playlisty „Polubione utwory”.
3. E2 dla Polubionych pokazuje utwory od najnowszego polubienia, z „Zamień” przy niedostępnych.
4. E4 pokazuje przed zapisem informację „W Polubionych utworach nowa wersja pojawi się na górze listy.” (A17).
5. Zapis w dwóch krokach: najpierw dodanie wybranej wersji, po potwierdzeniu usunięcie niedostępnej (A18, N2a).

## Dane
Czyta i zmienia Polubione utwory zalogowanego konta (Playlista z rodzajem „polubione”: zawsze możliwa edycja, bez pola „wersja”, kolejność według daty polubienia). Zamiana: wybrana wersja na górze, niedostępna usunięta, reszta bez zmian (wyjątek od N2).

## Kryteria akceptacji
- F09-KA1 [test]: Gdy atrapa ma 30 Polubionych utworów, w tym 2 niedostępne, to E1 pokazuje kafelek „Polubione utwory · 30 utworów”, a licznik rośnie o 2 względem samych playlist (12 → 14).
- F09-KA2 [test]: Gdy użytkownik zamieni niedostępny utwór z pozycji 7 w Polubionych, to wybrana wersja jest na pozycji 1, niedostępnej nie ma, liczba utworów to nadal 30, a kolejność pozostałych jest bez zmian (N2, A17).
- F09-KA3 [test]: Gdy dodanie wybranej wersji się nie uda, to niedostępny utwór zostaje, licznik się nie zmienia, a użytkownik widzi komunikat o błędzie zapisu (N2a).
- F09-KA4 [test]: Gdy dodanie się uda, a usunięcie niedostępnej nie, to użytkownik widzi komunikat z A18, a ponowienie usuwa tylko niedostępną; licznik spada o 1 dopiero po usunięciu.
- F09-KA5 [test]: Gdy wybrana wersja już jest w Polubionych, to aplikacja tylko usuwa niedostępną i pokazuje komunikat z A19; wybrana wersja nie występuje dwa razy.
- F09-KA6 [test]: Gdy konto nie ma żadnych Polubionych utworów, to kafelek pokazuje „0 utworów” i nie otwiera E2.
- F09-KA7 [ręcznie]: Gdy właściciel zamieni utwór w swoich Polubionych, to w aplikacji Spotify nowa wersja jest na górze Polubionych, a stara zniknęła.

## Przypadki brzegowe i błędy
- Niedostępnego utworu nie ma już w Polubionych w chwili zapisu (usunięty w Spotify w międzyczasie): aplikacja nic nie dodaje, wczytuje Polubione ponownie i pokazuje komunikat z F06-KA4 (odpowiednik A5).
- Jeśli Faza A pokaże, że da się zachować pierwotną datę polubienia, aplikacja ją zachowuje, a informacja z A17 znika (A17).
- Duża liczba Polubionych: stronicowanie i postęp jak w F02.
- Podwójne kliknięcie „Zapisz”: jedna zamiana (jak F06-KA5).

## Ochrona danych
Poziom P0. Uprawnienia do odczytu i zmiany Polubionych z sekcji 7. Testy na Polubionych Użytkownika A z F00. Przed pierwszą prawdziwą zamianą — weryfikacja Fazy C (sekcja 3, plan czasu).

## Poza zakresem tej karty
Inne części biblioteki (albumy, podcasty, obserwowani wykonawcy), cofnięcie zamiany.

## Jak sprawdzić ręcznie
1. W trybie atrapy sprawdź kafelek Polubionych na E1 i licznik 14.
2. Zamień pozycję 7 w Polubionych i sprawdź, że nowa wersja jest na górze, a liczba utworów to 30.
3. Na swoim koncie zamień jeden Polubiony utwór i sprawdź wynik w aplikacji Spotify.
