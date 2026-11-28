# F07 · Odsłuch w aplikacji przed wyborem
**Status:** zbudowana 28.11.2026 (druga wersja, wg prototypu v5) · **Priorytet:** MVP-2 · **Złożoność:** wysoka → poziom Wysoki — nowe połączenie ze Spotify (Web Playback SDK), dwa nowe uprawnienia, zależność od rodzaju konta i wiele stanów odtwarzacza
**Zależy od:** F05; sprawdzenie R8 w Fazie A · **Źródło:** brief (Ekran 4: odsłuch), `prototyp/prototyp_v5.html` (zakładka „Wybierz zamiennik”) i `prototyp/s1.png` — wzór wskazany przez właściciela 28.11.2026, DEC-7, A13, A14, R8

## Do przeczytania
AGENTS.md · docs/specyfikacja.md: sekcja 6 (Konto Spotify: konto Premium), sekcja 7 (uprawnienia, N1), sekcja 8 (decyzja Fazy A nr 7), sekcja 12 (R8) · design.md: sekcja 13 (Informacja o odsłuchu, Wiersz wersji, Pasek odtwarzacza) · prototyp: `prototyp_v5.html`, `s1.png` · docs/plan.md: część F07 (2.7, D36f–D38f)

## Cel
Użytkownik z kontem Premium słyszy każdą wersję przed wyborem, więc nie zamienia utworu w ciemno.

## Zachowanie
1. Na E4 każdy wiersz wersji ma układ z prototypu v5: ▶ | tytuł nad wykonawcą | album | rok | stan.
2. Kliknięcie ▶ odtwarza tę wersję w przeglądarce przez Web Playback SDK. ▶ staje się pauzą na zielonym kole, w kolumnie stanu pojawia się „Odtwarzanie…”, a na dole ekranu pasek odtwarzacza.
3. Pasek odtwarzacza (prototyp v5): po lewej tytuł oraz „wykonawca · album · rok”; pośrodku ⟲10, pauza/wznów, 10⟳ i suwak z bieżącym czasem i długością; po prawej „Nieoficjalne narzędzie, niezwiązane ze Spotify” i ■ (zatrzymaj i zamknij). Przewijanie (⟲10, 10⟳, suwak) jest nieaktywne, dopóki dźwięk nie ruszy. Suwak przewija dopiero po puszczeniu.
4. ▶ przy wersji, która już gra, wstrzymuje ją („Wstrzymano”); ponowne kliknięcie wznawia. Jednocześnie gra tylko jedna wersja; ▶ przy innej przenosi odtwarzanie.
5. Kliknięcie w wiersz (poza ▶) wybiera wersję: zielona ramka i „✓ Wybrano”; wybór innej przenosi ramkę. Odsłuch nie zmienia wyboru i niczego nie zapisuje (N1).
6. Koniec utworu zamyka pasek. Pauza z innego urządzenia pokazuje „Wstrzymano”.
7. Wyjście z E4 („Zapisz”, „Anuluj”, ścieżka nawigacji) zatrzymuje odtwarzanie; wylogowanie dodatkowo odłącza odtwarzacz od Spotify.
8. Bez konta Premium: ▶ nieaktywne i informacja „Odsłuch w aplikacji wymaga konta Spotify Premium.”; reszta E4 działa (A14).
9. Konto Premium, ale sesja bez uprawnień do odtwarzania (zalogowana przed tą kartą): ▶ nieaktywne i informacja „Aby odsłuchiwać wersje w aplikacji, zaloguj się ponownie — potrzebne jest uprawnienie do odtwarzania.” z przyciskiem „Zaloguj ponownie”.

10. Odsłuch na E2 (dopisane 28.11.2026 na prośbę właściciela): na liście utworów playlisty każdy dostępny utwór ma ▶ w pierwszej kolumnie, działający dokładnie jak na E4 — ten sam przycisk, stan „Odtwarzanie…” / „Wstrzymano” w kolumnie akcji, ten sam pasek odtwarzacza i te same informacje o Premium i uprawnieniach (na E2 mowa o „utworach”, nie o „wersjach”). Niedostępny utwór, plik lokalny i odcinek podcastu nie mają ▶. Wyjście z playlisty — także „Zamień” — zatrzymuje odsłuch. Testy: `testy/f07-odsluch-e2.test.js`.

## Dane
Czyta „konto Premium” z Konta Spotify (`GET /me`, pole `product`, `user-read-private`) i listę uprawnień przyznanych przy logowaniu (pole `scope` odpowiedzi tokenu, w pamięci karty przeglądarki). Odtwarzanie zleca wywołaniem `PUT /me/player/play?device_id=…` — zmienia ono tylko to, co gra, nie dane użytkownika (N1). Token oddaje wyłącznie SDK Spotify (N3). Prosi o `user-read-email`, bo SDK bez niego odrzuca token (plan D39f), ale e-maila nie odczytuje, nie wyświetla i nie zapisuje.

## Kryteria akceptacji
- F07-KA1 [test]: Gdy użytkownik z kontem Premium kliknie ▶ przy wersji 2, to atrapa odtwarzacza dostaje polecenie odtworzenia wersji 2, wiersz pokazuje „Odtwarzanie…” i pauzę na zielonym kole, a na dole jest pasek z tytułem, „wykonawca · album · rok”, czasem i dopiskiem.
- F07-KA2 [test]: Gdy w trakcie odtwarzania wersji 2 użytkownik kliknie ▶ przy wersji 4, to gra wersja 4, a wersja 2 wraca na ▶; wybór (np. wersja 1) się nie zmienia.
- F07-KA3 [test]: Gdy konto nie ma Premium, to przyciski ▶ są nieaktywne, a nad listą jest informacja „Odsłuch w aplikacji wymaga konta Spotify Premium.”; wybór i „Zapisz” działają normalnie.
- F07-KA4 [test]: Gdy użytkownik opuści E4 (Zapisz, Anuluj albo ścieżka nawigacji), to odtwarzanie się zatrzymuje; po „Wyloguj” odtwarzacz jest odłączony.
- F07-KA5 [test]: Gdy odtwarzacz zgłosi błąd albo nie wstanie, to wiersz pokazuje „Nie udało się odtworzyć. Spróbuj ponownie.”, pasek znika, a reszta E4 działa; aplikacja nie ponawia sama.
- F07-KA6 [test]: Gdy przez całą wizytę na E4 użytkownik tylko odsłuchuje, wstrzymuje i przewija, to nie ma żadnej operacji zapisu na playliście (N1).
- F07-KA7 [ręcznie]: Gdy właściciel z kontem Premium odsłucha wersję na swoim koncie, to słychać cały utwór w przeglądarce, a pauza, ⟲10, 10⟳ i suwak działają. Przy okazji sprawdza, czy odsłuch przerywa muzykę na innym urządzeniu (pytanie P3 z planu).
- F07-KA8 [test]: Gdy grająca wersja zostanie kliknięta ▶ albo przyciskiem pauzy na pasku, to odtwarzanie się wstrzymuje („Wstrzymano”, przycisk „Wznów”), a ponowne kliknięcie wznawia bez nowego polecenia odtworzenia.
- F07-KA9 [test]: Gdy użytkownik kliknie 10⟳ albo ⟲10, to odtwarzacz przewija o 10 s od bieżącej pozycji, nie poniżej zera; suwak przewija po puszczeniu i nie dalej niż pół sekundy przed koniec.
- F07-KA10 [test]: Gdy użytkownik kliknie w wiersz wersji, to wiersz dostaje zieloną ramkę i „✓ Wybrano”; kliknięcie w inny wiersz przenosi ramkę, a ▶ nie zmienia wyboru.
- F07-KA11 [test]: Gdy sesja Premium nie ma uprawnień do odtwarzania, to E4 pokazuje prośbę o ponowne logowanie z przyciskiem „Zaloguj ponownie”, a ▶ są nieaktywne.

## Przypadki brzegowe i błędy
- Przeglądarka bez obsługi SDK (także okno oparte na Electronie bez Widevine) albo SDK nie wstaje w 15 s: błąd odtwarzacza (F07-KA5).
- Spotify jeszcze nie widzi nowego urządzenia (404 zaraz po starcie SDK): aplikacja ponawia „odtwórz” dwa razy co 0,7 s; to nie jest ponawianie błędu z F07-KA5.
- Szybkie kliknięcia ▶ przy różnych wersjach: na ekranie zostaje ostatnio kliknięta.
- Koniec utworu (pauza na pozycji 0 albo w ostatnich 1,5 s): pasek się zamyka; pauza w środku utworu, której nie zlecił użytkownik: „Wstrzymano”.

## Ochrona danych
Poziom P0. Karta dokłada trzy uprawnienia: `streaming` (odtwarzanie przez SDK), `user-modify-playback-state` (wymagane przez `PUT /me/player/play`) i `user-read-email` (wymagane przez SDK; e-mail nie jest odczytywany — plan D39f, decyzja właściciela 28.11.2026). Po ich dodaniu trzeba się raz wylogować i zalogować ponownie. Token trafia tylko do SDK Spotify (`sdk.scdn.co`, N3). Przyczyna błędu odsłuchu trafia do konsoli przeglądarki bez tokenu i danych konta. Testy na atrapie odtwarzacza; konto „Użytkownik B” do testu braku Premium.

## Poza zakresem tej karty
Odsłuch na E3 (odsłuch na E2 dopisany 28.11.2026, punkt 10), regulacja głośności, link „Otwórz w Spotify” zamiast odsłuchu (odrzucony w DEC-7), sekcja „Wyszukaj inny utwór samodzielnie” z prototypu v5 (zbudowana 28.11.2026 jako karta F10).

## Jak sprawdzić ręcznie
1. W trybie atrapy jako Użytkownik A kliknij ▶ przy jednej wersji: zielone koło z pauzą, „Odtwarzanie…”, pasek na dole z czasem, który biegnie.
2. Kliknij ▶ przy innej wersji: odtwarzanie przechodzi na nią. Kliknij ją jeszcze raz: „Wstrzymano”.
3. Na pasku: 10⟳ i ⟲10 przesuwają czas, przeciągnij suwak i puść, ■ zamyka pasek.
4. Kliknij w wiersz jednej wersji, potem drugiej: zielona ramka i „✓ Wybrano” przechodzą na drugą.
5. Jako Użytkownik B otwórz E4: ▶ nieaktywne, informacja o Premium, „Zapisz” działa po wyborze.
6. Wejdź na dowolną playlistę (E2): przy dostępnych utworach jest ▶, przy niedostępnych nie ma. Kliknij ▶ — pasek na dole, „Odtwarzanie…” w wierszu; wróć na „Playlisty” — odsłuch milknie.
7. Na prawdziwym koncie Premium: wyloguj się i zaloguj ponownie (nowe uprawnienia), odsłuchaj wersję — słychać cały utwór; sprawdź, czy milknie muzyka na telefonie (P3).
