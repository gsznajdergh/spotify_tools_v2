# Spotify tools
Narzędzie w przeglądarce dla właściciela konta Spotify: zbiera niedostępne (szare) utwory ze wszystkich playlist w jednym miejscu, podpowiada dostępne wersje tego samego utworu i wstawia wybraną wersję na miejsce niedostępnej. Nieoficjalne narzędzie, niezwiązane ze Spotify.

## Wypróbuj
- Aplikacja: [uzupełnia: właściciel po publikacji (F08)]
- Konto: aplikacja nie ma własnych kont — logujesz się swoim kontem Spotify, jeśli właściciel dodał je do listy dostępu (najwyżej 5 osób). Lokalnie można ją wypróbować na danych demonstracyjnych w trybie atrapy (F00).
- Film demo: brak

## Główna ścieżka
Właściciel konta Spotify → loguje się przez Spotify → widzi swoje playlisty i licznik utworów niedostępnych → wybiera niedostępny utwór (z listy zbiorczej albo z playlisty) → porównuje do 5 dostępnych wersji → klika „Zapisz” → na prawdziwej playliście w Spotify nowa wersja stoi na miejscu starej, a licznik maleje o 1.

## Stan funkcji
| ID | Funkcja | Priorytet | Status | Weryfikacja |
|---|---|---|---|---|
| F00 | Fundament i zabezpieczenia | MVP-1 | gotowa | — |
| F01 | Logowanie i wylogowanie przez Spotify | MVP-1 | gotowa | — |
| F02 | Playlisty i licznik niedostępnych | MVP-1 | gotowa | sprawdzona na prawdziwym koncie 25.11.2026 |
| F03 | Playlista i lista utworów niedostępnych | MVP-1 | gotowa | atrybucja Spotify w stopce E2 i E3 |
| F04 | Lista utworów niedostępnych | — | scalona z F03 (DEC-5) | — |
| F05 | Wyszukiwanie zamienników | MVP-1 | gotowa | do sprawdzenia na prawdziwym koncie (punkt kontrolny: widać wersje, nic się nie zmienia) |
| F06 | Zapis zamiany na playliście | MVP-1 | gotowa | Faza C 28.11.2026: PASS po trzech turach — `docs/weryfikacja/F06.md`; zamiana na prawdziwym koncie dopiero po bramce danych |
| F07 | Odsłuch w aplikacji przed wyborem | MVP-2 | gotowa | do sprawdzenia na prawdziwym koncie Premium (F07-KA7: dźwięk, cały utwór czy fragment, muzyka na innym urządzeniu) |
| F08 | Publikacja i dostęp dla kilku osób | MVP-2 | do zrobienia | — |
| F09 | Polubione utwory | MVP-2 | do zrobienia | [uzupełnia: Faza C — docs/weryfikacja/F09.md] |

## Zmiany względem specyfikacji
- F00: krój Inter nie jest ładowany z zewnętrznego serwera z czcionkami, mimo że `design.md` go wymienia. Taki serwer widziałby adresy IP użytkowników, a `AGENTS.md` zabrania usług firm trzecich. Aplikacja używa Inter, jeśli jest w systemie, w przeciwnym razie zapasowego kroju bezszeryfowego; dołożenie Inter lokalnie opisuje sekcja „Jak uruchomić lokalnie”.
- F00: odcień akcentu zmieniony przez właściciela 28.11.2026 (DEC-21): zielony z logo Spotify `#1ed760`, hover `#1db954`. Zastępuje miętowy `#3fe0b0` wybrany 25.11.2026.
- F01: nazwa konta, kraj i rodzaj konta nie są zapisywane w pamięci przeglądarki — zostają tylko w pamięci modułu i po odświeżeniu strony są czytane ponownie ze Spotify (`docs/plan.md`, D18). W pamięci karty jest wyłącznie token.
- F01: ekran logowania w trybie atrapy ma dodatkowy wybór konta fikcyjnego (Użytkownik A / Użytkownik B). Bez niego nie da się ręcznie sprawdzić niezmiennika N6 opisanego w karcie F01 (`docs/plan.md`, D19). Poza trybem atrapy tego wyboru nie ma.
- F02: na ekranie „Playlisty” widać tylko playlisty, które możesz poprawić: własne — prywatne i publiczne — oraz cudze współtworzone. Playlisty obserwowane, których nie możesz edytować, nie pokazują się wcale; specyfikacja (A2) przewidywała dla nich kafelek bez liczby utworów. Decyzja właściciela z 25.11.2026, `docs/plan.md` 2.16. Licznik się przez to nie zmienia — tych playlist i wcześniej nie liczył.
- F02: kafelek playlisty pokazuje jej okładkę ze Spotify (DEC-22, 28.11.2026). W trybie atrapy okładek nie ma — dane startowe są fikcyjne i nie sięgają do sieci — więc lokalnie kafelki pokazują zastępczy znak; prawdziwe grafiki widać po zalogowaniu na własne konto.
- F02: kafelek playlisty pokazuje pod liczbą utworów liczbę jej niedostępnych utworów, gdy jest ich co najmniej jeden (DEC-23, 28.11.2026). Liczby ze wszystkich kafelków sumują się do licznika przy przycisku „Utwory niedostępne”.
- F02: licznik obejmuje na razie tylko playlisty. Polubione utwory dochodzą do niego w karcie F09 (`docs/plan.md` 2.16).
- F05: link przy każdej wersji na ekranie „Wybierz zamiennik” ma angielską etykietę „PLAY ON SPOTIFY”, choć cały interfejs jest polski. Wytyczne marki Spotify dopuszczają tylko trzy etykiety i wszystkie są po angielsku — to nazwany wyjątek od A9 (`docs/plan.md`, 2.12 i sekcja 10 P4).
- F06: gdy ten sam niedostępny utwór stoi kilka razy na jednej playliście, jedno kliknięcie „Zapisz” wstawia wybraną wersję na wszystkie te pozycje, a licznik maleje o ich liczbę, nie o jeden (DEC-20). Ten sam utwór na innej playliście to osobna zamiana.
- F06: nowa wersja ma w Spotify bieżącą datę dodania — starej daty nie da się zachować (A11).
- F06: „za dużo zapytań” przy zapisie pokazuje komunikat o nieudanym zapisie i aplikacja nie ponawia go sama (A4). Jeśli odmowa przyszła przed dodaniem nowej wersji, playlista zostaje bez zmian; jeśli po — aplikacja mówi to wprost i podaje pozycje, na których stoją teraz obie wersje.
- F01: gdy w `.env` nie ma `VITE_SPOTIFY_CLIENT_ID`, przycisk logowania prowadzi na stronę Spotify z pustym identyfikatorem i Spotify odpowiada błędem. To ustawienie, nie błąd aplikacji — karta F01 nie opisuje komunikatu dla brakującej konfiguracji.

## Znane ograniczenia
- Z aplikacji korzysta najwyżej 5 osób (tryb deweloperski Spotify, DEC-14); każdą osobę dodaje ręcznie właściciel w panelu Spotify.
- Aplikacja działa tylko wtedy, gdy konto właściciela aplikacji w Spotify ma aktywne Premium (R7).
- Odsłuch wersji w aplikacji wymaga konta Spotify Premium (DEC-7).
- W Polubionych utworach nowa wersja pojawia się na górze listy, a nie na miejscu starej (A17).
- Dopasowanie po tytule może pokazać inny utwór o tym samym tytule; błędną zamianę cofa się w Spotify (R5).
- Tylko komputer i tryb ciemny; interfejs po polsku.
- Token w przeglądarce widzi każdy, kto ma dostęp do tego komputera i otwartej karty. Token żyje w pamięci jednej karty przeglądarki: zamknięcie karty albo „Wyloguj” go usuwa, a nowa karta wymaga ponownego logowania.
- Przy wielu playlistach pierwsze wczytanie po zalogowaniu trwa: aplikacja pyta o utwory każdej Twojej playlisty po 50 pozycji na raz (F02). Postęp widać na ekranie, a przy limicie zapytań Spotify aplikacja czeka tyle, ile każe Spotify, i wczytuje dalej.
- Prototyp testowały 2 osoby, bez wyniku dla głównego założenia (R3).

## Bezpieczeństwo i dane
- Poziom ochrony danych: P0 — aplikacja nie ma własnej bazy i niczego nie przechowuje; dane zostają w Spotify.
- Bramka prawdziwych danych: jeszcze nie
- Weryfikacja całego MVP: [uzupełnia: Faza C — docs/weryfikacja/MVP.md]

## Jak uruchomić lokalnie

Potrzebujesz Node.js w wersji 20.11 lub nowszej (sprawdzisz poleceniem `node -v`).

**1. Pobierz biblioteki** — raz, w folderze projektu:

```
npm install
```

**2. Przygotuj plik z ustawieniami** — skopiuj przykład i otwórz kopię w edytorze:

```
copy .env.example .env
```

(na macOS i Linuksie: `cp .env.example .env`)

W pliku `.env` wpisz:

```
VITE_SPOTIFY_CLIENT_ID=
VITE_SPOTIFY_REDIRECT_URI=http://127.0.0.1:5173/
VITE_TRYB_ATRAPY=tak
```

- `VITE_TRYB_ATRAPY=tak` to **tryb atrapy**: aplikacja pokazuje fikcyjne dane i nie łączy się ze Spotify. W tym trybie `VITE_SPOTIFY_CLIENT_ID` możesz zostawić puste.
- Żeby połączyć się z prawdziwym Spotify, zmień wartość na `VITE_TRYB_ATRAPY=nie` i wpisz identyfikator aplikacji z panelu Spotify for Developers. Adres powrotu w panelu Spotify musi być dokładnie taki sam jak `VITE_SPOTIFY_REDIRECT_URI`.
- Plik `.env` nigdy nie trafia do repozytorium — pilnuje tego `.gitignore`, a test w `testy/f00-konfiguracja.test.js` to sprawdza.

**3. Uruchom aplikację:**

```
npm run dev
```

Otwórz **http://127.0.0.1:5173/**. Ten dokładny adres jest wymagany: Spotify nie przyjmuje już adresu `localhost`, a adres powrotu w panelu Spotify musi się zgadzać co do znaku. W trybie atrapy zobaczysz ekran logowania z dodatkowym wyborem konta fikcyjnego (Użytkownik A / Użytkownik B) — ten wybór jest tylko w trybie atrapy. Po kliknięciu „Zaloguj przez Spotify” aplikacja nie wychodzi do Spotify, tylko loguje się na fikcyjnym koncie i pokazuje ekran „Playlisty”: dla Użytkownika A 6 kafelków (Poranek, Trening, Wieczór, Podróże, Skupienie i jedna cudza obserwowana z dopiskiem „Playlista innej osoby — nie można jej sprawdzić”), dla Użytkownika B 2 kafelki. U góry widać nazwę konta i przycisk „Wyloguj”.

Poza trybem atrapy kliknięcie „Zaloguj przez Spotify” prowadzi na stronę Spotify z listą uprawnień. Aplikacja prosi o pięć: odczyt playlist prywatnych i współtworzonych, zmianę playlist prywatnych i publicznych oraz odczyt kraju i rodzaju konta. O e-mail nie prosi nigdy. Karta F07 nie dołożyła żadnego uprawnienia — odsłuch gra wbudowanym odtwarzaczem Spotify, który nie korzysta z tokenu aplikacji. Uprawnienia do Polubionych utworów dochodzą w karcie F09; po tej karcie trzeba się raz wylogować i zalogować ponownie, bo Spotify nadaje uprawnienia tylko przy logowaniu.

**4. Uruchom testy** — jednym poleceniem:

```
npm test
```

Testy korzystają wyłącznie z atrapy Spotify. Każde wywołanie sieci poza atrapę jest blokowane i zgłaszane jako błąd testu (niezmiennik N3).

**Dane startowe atrapy** siedzą w jednym pliku: `src/atrapa/dane-startowe.js`. Wszystkie są fikcyjne. Liczby w testach są z nich wyliczane, a nie wpisywane — dzięki temu zmiana danych nie wymaga przepisywania testów.

**Krój Inter** nie jest ładowany z cudzego serwera, żeby nie wysyłać tam adresów IP użytkowników. Jeśli nie masz go w systemie, aplikacja użyje zapasowego kroju bezszeryfowego. Żeby dołożyć Inter lokalnie: `npm i @fontsource/inter` i import w `src/style/app.css`.

**Co widać po karcie F02:** ekran „Playlisty” z kafelkami playlist, które możesz poprawić, i przycisk „Utwory niedostępne” z licznikiem. Na danych demonstracyjnych dla Użytkownika A to 5 kafelków i licznik 12.

**Co widać po karcie F03:** kafelki playlist są klikalne i prowadzą na ekran playlisty (E2) z numerem, tytułem, wykonawcą, albumem i rokiem. Utwory niedostępne są tam oznaczone etykietą „Niedostępny” i mają przycisk „Zamień”. Przycisk „Utwory niedostępne” otwiera listę wszystkich niedostępnych pozycji ze wszystkich Twoich playlist (E3) — na danych demonstracyjnych 11 wierszy przy liczniku 12, bo jeden utwór stoi dwa razy na tej samej playliście i ma jeden wiersz z dopiskiem o dwóch wystąpieniach. Z obu ekranów „Zamień” prowadzi na ekran wyboru zamiennika. W stopce każdego ekranu z danymi ze Spotify — czyli na E1, E2 i E3 — jest logo Spotify; tego wymagają wytyczne przy pokazywaniu danych ze Spotify.

**Co widać po karcie F05:** ekran „Wybierz zamiennik” (E4) pokazuje, który utwór zastępujesz, i do 5 dostępnych wersji od najnowszej: tytuł, wykonawca, album, rok i link „PLAY ON SPOTIFY”. Nic nie jest zaznaczone z góry, a „Zapisz” jest nieaktywny, dopóki nie wybierzesz wersji. Gdy nie ma żadnej wersji tego wykonawcy, aplikacja pokazuje wersje innych wykonawców i ostrzega o tym nad listą.

**Co widać po karcie F06:** „Zapisz” naprawdę zmienia playlistę. Przycisk pokazuje w tym czasie „Zapisywanie…”, a po potwierdzeniu przez Spotify wracasz na ekran, z którego przyszedłeś, z komunikatem „Zapisano. Utwór został zastąpiony.”; licznik niedostępnych maleje, a wiersz znika z listy. Na danych demonstracyjnych zamiana pozycji 12 na „Poranku” zmienia licznik z 12 na 11, a zamiana powtórzonego utworu na „Podróżach” — z 12 na 10, bo obejmuje obie jego pozycje. Gdy Spotify odrzuci dodanie nowej wersji, playlista zostaje bez zmian, komunikat staje nad przyciskami, a wybrana wersja pozostaje zaznaczona. Gdy dodanie przejdzie, ale nie uda się usunąć starego utworu, aplikacja mówi to wprost — na playliście stoją wtedy obie wersje i komunikat podaje numer pozycji do sprawdzenia w Spotify. Gdy playlista zmieniła się w Spotify od wczytania, aplikacja nic nie zapisuje i prosi o sprawdzenie, czy utwór nadal stoi na tej pozycji.

**Co widać po karcie F07:** przy każdej wersji na ekranie „Wybierz zamiennik” jest przycisk ▶. Kliknięcie odtwarza tę wersję we wbudowanym odtwarzaczu Spotify na dole strony, a wiersz pokazuje „Odtwarzanie…” i przycisk zatrzymania. Gra zawsze jedna wersja: ▶ przy innej przenosi odtwarzanie. Wyjście z ekranu — „Zapisz”, „Anuluj” albo ścieżka nawigacji — zatrzymuje odtwarzanie. Odsłuch niczego nie wybiera i nic nie zapisuje.

Dwie rzeczy warto wiedzieć. Odtwarzacz gra **cały utwór tylko wtedy, gdy jesteś zalogowany na konto Premium w tej samej przeglądarce**; w przeciwnym razie Spotify oddaje fragment około 30 sekund, a aplikacja nie ma na to wpływu i nie potrafi tego sprawdzić. Jeśli Twoje konto nie jest kontem Premium, przyciski ▶ są nieaktywne i nad listą stoi informacja o tym — wybór wersji i „Zapisz” działają normalnie, a album i rok przy każdej wersji pozwalają je rozróżnić bez odsłuchu.

**Co jeszcze nie działa:** Polubione utwory (F09) i publikacja dla kilku osób (F08).

## Dokumentacja
- Brief, prototyp i testy prototypu: docs/brief.md, prototyp/prototyp_v4.html, docs/wnioski-z-testow.md
- Wygląd: design.md
- Specyfikacja i karty funkcji: docs/specyfikacja.md, docs/funkcje/
- Plan techniczny: docs/plan.md
- Raporty weryfikacji: docs/weryfikacja/
- Testy aplikacji z ludźmi: docs/wnioski-z-testow-aplikacji.md
- Wnioski z pracy z agentem: `.trail/learnings/` (Trail-code)
