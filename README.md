# Spotify tools
Narzędzie w przeglądarce dla właściciela konta Spotify: zbiera niedostępne (szare) utwory ze wszystkich playlist w jednym miejscu, podpowiada dostępne wersje tego samego utworu i wstawia wybraną wersję na miejsce niedostępnej. Nieoficjalne narzędzie, niezwiązane ze Spotify.

## Wypróbuj
- Aplikacja: [uzupełnia: właściciel — publiczny adres z Railway, `https://<nazwa>.up.railway.app/`] (F08)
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
| F06 | Zapis zamiany na playliście | MVP-1 | gotowa | Faza C 28.11.2026: PASS po trzech turach — `docs/weryfikacja/F06.md`; pierwsza zamiana na kopii playlisty na prawdziwym koncie 28.11.2026 (F06-KA6) — zgodna z N2 i N4 |
| F07 | Odsłuch w aplikacji przed wyborem | MVP-2 | gotowa (druga wersja, wg prototypu v5; od 28.11.2026 także na liście utworów playlisty) | do sprawdzenia na prawdziwym koncie Premium (F07-KA7: dźwięk, pauza, ±10 s, suwak, muzyka na innym urządzeniu); wymaga jednorazowego ponownego logowania |
| F08 | Publikacja i dostęp dla kilku osób | MVP-2 | gotowa (hosting: Railway) | KA3 i KA4 testami; KA1 i KA5 sprawdzone pod publicznym adresem 28.11.2026; KA2 i KA6 (znajomi) po bramce prawdziwych danych |
| F09 | Polubione utwory | MVP-2 | gotowa | pierwszy krok na prawdziwym koncie (kształt odpowiedzi `GET /me/tracks` i `/me/library`) i Faza C jeszcze przed nami; wymaga jednorazowego ponownego logowania |
| F10 | Wyszukaj inny utwór samodzielnie | MVP-2 | gotowa (28.11.2026, prośba właściciela) | do sprawdzenia na prawdziwym koncie (F10-KA8: wyszukanie utworu spoza listy wersji) |

## Zmiany względem specyfikacji
- F00: krój Inter nie jest ładowany z zewnętrznego serwera z czcionkami, mimo że `design.md` go wymienia. Taki serwer widziałby adresy IP użytkowników, a `AGENTS.md` zabrania usług firm trzecich. Aplikacja używa Inter, jeśli jest w systemie, w przeciwnym razie zapasowego kroju bezszeryfowego; dołożenie Inter lokalnie opisuje sekcja „Jak uruchomić lokalnie”.
- F00: odcień akcentu zmieniony przez właściciela 28.11.2026 (DEC-21): zielony z logo Spotify `#1ed760`, hover `#1db954`. Zastępuje miętowy `#3fe0b0` wybrany 25.11.2026.
- F01: nazwa konta, kraj i rodzaj konta nie są zapisywane w pamięci przeglądarki — zostają tylko w pamięci modułu i po odświeżeniu strony są czytane ponownie ze Spotify (`docs/plan.md`, D18). W pamięci karty jest wyłącznie token.
- F01: ekran logowania w trybie atrapy ma dodatkowy wybór konta fikcyjnego (Użytkownik A / Użytkownik B). Bez niego nie da się ręcznie sprawdzić niezmiennika N6 opisanego w karcie F01 (`docs/plan.md`, D19). Poza trybem atrapy tego wyboru nie ma.
- F02: na ekranie „Playlisty” widać tylko playlisty, które możesz poprawić: własne — prywatne i publiczne — oraz cudze współtworzone. Playlisty obserwowane, których nie możesz edytować, nie pokazują się wcale; specyfikacja (A2) przewidywała dla nich kafelek bez liczby utworów. Decyzja właściciela z 25.11.2026, `docs/plan.md` 2.16. Licznik się przez to nie zmienia — tych playlist i wcześniej nie liczył.
- F02: kafelek playlisty pokazuje jej okładkę ze Spotify (DEC-22, 28.11.2026). W trybie atrapy okładek nie ma — dane startowe są fikcyjne i nie sięgają do sieci — więc lokalnie kafelki pokazują zastępczy znak; prawdziwe grafiki widać po zalogowaniu na własne konto.
- F02: kafelek playlisty pokazuje pod liczbą utworów liczbę jej niedostępnych utworów, gdy jest ich co najmniej jeden (DEC-23, 28.11.2026). Liczby ze wszystkich kafelków sumują się do licznika przy przycisku „Utwory niedostępne”.
- F02: przełącznik „Tylko playlisty z niedostępnymi utworami” na ekranie „Playlisty”, pod przyciskiem „Utwory niedostępne” (28.11.2026, prośba właściciela). Domyślnie zaznaczony — widać tylko playlisty i Polubione, które mają co poprawić; po odznaczeniu wracają wszystkie. Na danych demonstracyjnych każda playlista ma coś niedostępnego, więc różnicę widać dopiero na prawdziwym koncie.
- F09: licznik obejmuje od karty F09 także Polubione utwory — na danych demonstracyjnych rośnie z 12 na 14. Kafelek „Polubione utwory” stoi pierwszy na ekranie „Playlisty”; gdy Polubionych nie ma ani jednego, kafelek pokazuje „0 utworów” i nie da się go otworzyć.
- F10: na ekranie „Wybierz zamiennik”, pod listą wersji, jest sekcja „Wyszukaj inny utwór samodzielnie” (28.11.2026, prośba właściciela; wzór: prototyp v5). Wpisujesz wykonawcę, tytuł albo oba, a aplikacja pokazuje do 5 najnowszych dostępnych utworów — z odsłuchem i wyborem jak przy wersjach — i „Zapisz” zastępuje nimi niedostępny utwór. Wcześniej ta sekcja była na liście „Później”.
- F07: odsłuch działa też na liście utworów playlisty (28.11.2026, prośba właściciela) — ▶ przy każdym dostępnym utworze, ten sam pasek odtwarzacza co na ekranie „Wybierz zamiennik”. Niedostępne utwory nie mają ▶, bo Spotify ich nie odtworzy. Wyjście z playlisty zatrzymuje odsłuch.
- F05/F07: przy wersjach na ekranie „Wybierz zamiennik” nie ma linku „PLAY ON SPOTIFY” — usunięty decyzją właściciela 28.11.2026 (plan D37f). Specyfikacja i wytyczne Spotify wymagają linku przy treściach ze Spotify; atrybucją zostaje logo w stopce, a ryzyko jest zapisane w specyfikacji (sekcja 9).
- F06: gdy ten sam niedostępny utwór stoi kilka razy na jednej playliście, jedno kliknięcie „Zapisz” wstawia wybraną wersję na wszystkie te pozycje, a licznik maleje o ich liczbę, nie o jeden (DEC-20). Ten sam utwór na innej playliście to osobna zamiana.
- F06: nowa wersja ma w Spotify bieżącą datę dodania — starej daty nie da się zachować (A11).
- F06: „za dużo zapytań” przy zapisie pokazuje komunikat o nieudanym zapisie i aplikacja nie ponawia go sama (A4). Jeśli odmowa przyszła przed dodaniem nowej wersji, playlista zostaje bez zmian; jeśli po — aplikacja mówi to wprost i podaje pozycje, na których stoją teraz obie wersje.
- F01: gdy w `.env` (lokalnie) albo w zmiennych Railway (opublikowana wersja) nie ma `VITE_SPOTIFY_CLIENT_ID`, przycisk logowania prowadzi na stronę Spotify z pustym identyfikatorem i Spotify odpowiada błędem o brakującym `client_id`. To ustawienie, nie błąd aplikacji — karta F01 nie opisuje komunikatu dla brakującej konfiguracji (propozycja w `docs/plan.md`, „Później”).
- F08: hosting to Railway, nie Vercel, jak podawał przykład w specyfikacji (decyzja właściciela z 28.11.2026, `docs/plan.md` D44f). Railway buduje stronę poleceniem `npm run build` i podaje gotowe pliki — aplikacja nadal nie ma żadnego własnego elementu serwerowego, więc poziom ochrony zostaje P0.
- F08: na ekranie logowania zdanie „Aplikacja nie ma własnych kont i nic nie przechowuje…” zastąpiła informacja z karty F08: „Aplikacja odczytuje Twoje playlisty w Spotify i niczego nie przechowuje. Zmienia playlistę tylko wtedy, gdy klikniesz „Zapisz”.”

## Znane ograniczenia
- Z aplikacji korzysta najwyżej 5 osób (tryb deweloperski Spotify, DEC-14); każdą osobę dodaje ręcznie właściciel w panelu Spotify. Konto spoza tej listy po zalogowaniu wraca na ekran logowania z komunikatem „Twoje konto nie ma jeszcze dostępu do aplikacji. Poproś właściciela o dodanie.”
- Limit zapytań do Spotify jest wspólny dla wszystkich osób korzystających z aplikacji (R4). Gdy kilka osób wczytuje playlisty naraz, aplikacja może czekać dłużej — tak samo jak przy limicie dla jednej osoby (F02).
- Hosting (Railway) widzi adresy IP osób, które otwierają stronę — tak jak każdy serwer stron. Aplikacja nie dokłada analityki ani skryptów firm trzecich.
- Aplikacja działa tylko wtedy, gdy konto właściciela aplikacji w Spotify ma aktywne Premium (R7). Gdy Premium wygaśnie, aplikacja przestaje działać dla wszystkich pięciu osób, nie tylko dla właściciela.
- Odsłuch wersji w aplikacji wymaga konta Spotify Premium (DEC-7).
- W Polubionych utworach nowa wersja pojawia się na górze listy, a nie na miejscu starej (A17) — daty polubienia nie da się ustawić. Ekran „Wybierz zamiennik” mówi o tym przed zapisem.
- Dopasowanie po tytule może pokazać inny utwór o tym samym tytule; błędną zamianę cofa się w Spotify (R5).
- Tylko komputer i tryb ciemny; interfejs po polsku.
- Token w przeglądarce widzi każdy, kto ma dostęp do tego komputera i otwartej karty. Token żyje w pamięci jednej karty przeglądarki: zamknięcie karty albo „Wyloguj” go usuwa, a nowa karta wymaga ponownego logowania.
- Przy wielu playlistach pierwsze wczytanie po zalogowaniu trwa: aplikacja pyta o utwory każdej Twojej playlisty po 50 pozycji na raz (F02). Postęp widać na ekranie, a przy limicie zapytań Spotify aplikacja czeka tyle, ile każe Spotify, i wczytuje dalej.
- Prototyp testowały 2 osoby, bez wyniku dla głównego założenia (R3).

## Bezpieczeństwo i dane
- Poziom ochrony danych: P0 — aplikacja nie ma własnej bazy i niczego nie przechowuje; dane zostają w Spotify.
- Bramka prawdziwych danych: odhaczona 28.11.2026 (specyfikacja, sekcja 7). Pierwsza zamiana na kopii playlisty na prawdziwym koncie zgodna z N2 i N4.
- Hosting (Railway) zapisuje w logach adres IP i przeglądarkę osób otwierających stronę — bez parametrów adresu, przez 90 dni, w USA; nie da się tego wyłączyć. Aplikacja nie wysyła tam tokenu ani danych konta.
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

Poza trybem atrapy kliknięcie „Zaloguj przez Spotify” prowadzi na stronę Spotify z listą uprawnień. Aplikacja prosi o dziesięć: odczyt playlist prywatnych i współtworzonych, zmianę playlist prywatnych i publicznych, odczyt kraju i rodzaju konta, od karty F07 — odtwarzanie w przeglądarce, sterowanie odtwarzaniem i adres e-mail, a od karty F09 — odczyt i zmianę Polubionych utworów. E-mail jest na liście tylko dlatego, że odtwarzacz Spotify bez tego uprawnienia nie działa; aplikacja go nie odczytuje, nie pokazuje i nie zapisuje. Odsłuch sprawdzaj w Chrome albo Edge. Gdy nie zadziała, otwórz konsolę (F12) — przyczyna jest w linii zaczynającej się od `[Spotify tools] Odsłuch nie zadziałał`. **Po karcie F07 trzeba się raz wylogować i zalogować ponownie**, bo Spotify nadaje uprawnienia tylko przy logowaniu; dopóki tego nie zrobisz, ekran „Wybierz zamiennik” pokaże prośbę o ponowne logowanie z przyciskiem. To samo dotyczy karty F09: dopóki się nie przelogujesz, na ekranie „Playlisty” zamiast kafelka Polubionych zobaczysz informację „Aby zobaczyć Polubione utwory, wyloguj się i zaloguj ponownie”.

**4. Uruchom testy** — jednym poleceniem:

```
npm test
```

Testy korzystają wyłącznie z atrapy Spotify. Każde wywołanie sieci poza atrapę jest blokowane i zgłaszane jako błąd testu (niezmiennik N3).

**Dane startowe atrapy** siedzą w jednym pliku: `src/atrapa/dane-startowe.js`. Wszystkie są fikcyjne. Liczby w testach są z nich wyliczane, a nie wpisywane — dzięki temu zmiana danych nie wymaga przepisywania testów.

**Krój Inter** nie jest ładowany z cudzego serwera, żeby nie wysyłać tam adresów IP użytkowników. Jeśli nie masz go w systemie, aplikacja użyje zapasowego kroju bezszeryfowego. Żeby dołożyć Inter lokalnie: `npm i @fontsource/inter` i import w `src/style/app.css`.

**Co widać po karcie F02:** ekran „Playlisty” z kafelkami playlist, które możesz poprawić, i przycisk „Utwory niedostępne” z licznikiem. Na danych demonstracyjnych dla Użytkownika A to 5 kafelków i licznik 12.

**Co widać po karcie F03:** kafelki playlist są klikalne i prowadzą na ekran playlisty (E2) z numerem, tytułem, wykonawcą, albumem i rokiem. Utwory niedostępne są tam oznaczone etykietą „Niedostępny” i mają przycisk „Zamień”. Przycisk „Utwory niedostępne” otwiera listę wszystkich niedostępnych pozycji ze wszystkich Twoich playlist (E3) — na danych demonstracyjnych 11 wierszy przy liczniku 12, bo jeden utwór stoi dwa razy na tej samej playliście i ma jeden wiersz z dopiskiem o dwóch wystąpieniach. Z obu ekranów „Zamień” prowadzi na ekran wyboru zamiennika. W stopce każdego ekranu z danymi ze Spotify — czyli na E1, E2 i E3 — jest logo Spotify; tego wymagają wytyczne przy pokazywaniu danych ze Spotify.

**Co widać po karcie F05:** ekran „Wybierz zamiennik” (E4) pokazuje, który utwór zastępujesz, i do 5 dostępnych wersji od najnowszej: tytuł, wykonawca, album i rok. Nic nie jest zaznaczone z góry, a „Zapisz” jest nieaktywny, dopóki nie wybierzesz wersji. Gdy nie ma żadnej wersji tego wykonawcy, aplikacja pokazuje wersje innych wykonawców i ostrzega o tym nad listą.

**Co widać po karcie F06:** „Zapisz” naprawdę zmienia playlistę. Przycisk pokazuje w tym czasie „Zapisywanie…”, a po potwierdzeniu przez Spotify wracasz na ekran, z którego przyszedłeś, z komunikatem „Zapisano. Utwór został zastąpiony.”; licznik niedostępnych maleje, a wiersz znika z listy. Na danych demonstracyjnych zamiana pozycji 12 na „Poranku” zmienia licznik z 12 na 11, a zamiana powtórzonego utworu na „Podróżach” — z 12 na 10, bo obejmuje obie jego pozycje. Gdy Spotify odrzuci dodanie nowej wersji, playlista zostaje bez zmian, komunikat staje nad przyciskami, a wybrana wersja pozostaje zaznaczona. Gdy dodanie przejdzie, ale nie uda się usunąć starego utworu, aplikacja mówi to wprost — na playliście stoją wtedy obie wersje i komunikat podaje numer pozycji do sprawdzenia w Spotify. Gdy playlista zmieniła się w Spotify od wczytania, aplikacja nic nie zapisuje i prosi o sprawdzenie, czy utwór nadal stoi na tej pozycji.

**Co widać po karcie F07:** ekran „Wybierz zamiennik” wygląda jak prototyp v5. Każda wersja to wiersz: ▶, tytuł nad wykonawcą, album, rok i stan. Kliknięcie w wiersz wybiera wersję — dostaje zieloną ramkę i „✓ Wybrano”, a wybór innej przenosi ramkę. Kliknięcie ▶ odtwarza wersję w przeglądarce: przycisk staje się zieloną pauzą, wiersz pokazuje „Odtwarzanie…”, a na dole pojawia się pasek odtwarzacza — tytuł, wykonawca · album · rok, cofnij i przewiń o 10 sekund, pauza, suwak z czasem i ■ zamykające pasek. Ponowne ▶ przy grającej wersji ją wstrzymuje. Gra zawsze jedna wersja. Wyjście z ekranu zatrzymuje odtwarzanie. Odsłuch niczego nie wybiera i nic nie zapisuje.

Odsłuch wymaga konta Premium. Bez niego przyciski ▶ są nieaktywne i nad listą stoi informacja — wybór wersji i „Zapisz” działają normalnie, a album i rok pozwalają rozróżnić wersje bez odsłuchu.

**Co widać po karcie F09:** na początku ekranu „Playlisty” stoi kafelek „Polubione utwory” z liczbą utworów, a jego niedostępne utwory liczą się do licznika — na danych demonstracyjnych 14 zamiast 12. Polubione otwierają się i porządkują jak playlista: lista od najnowszego polubienia, „Zamień” przy niedostępnych, te same wiersze na liście „Utwory niedostępne” z playlistą „Polubione utwory”. Przed zapisem ekran „Wybierz zamiennik” informuje, że nowa wersja pojawi się na górze listy. Zapis idzie w dwóch krokach: najpierw dodanie wybranej wersji, dopiero po potwierdzeniu usunięcie niedostępnej — nigdy odwrotnie, żeby utwór nie zniknął bez zamiennika. Gdy pierwszy krok się nie uda, w Polubionych nic się nie zmienia. Gdy uda się pierwszy, a nie drugi, aplikacja mówi to wprost i daje przycisk „Usuń starą wersję”, który dokańcza samo usunięcie; licznik maleje dopiero wtedy. Gdy wybrana wersja była już w Polubionych, aplikacja tylko usuwa niedostępną i mówi o tym.

**Co widać po karcie F08:** na ekranie logowania, pod przyciskiem, stoi informacja „Aplikacja odczytuje Twoje playlisty w Spotify i niczego nie przechowuje. Zmienia playlistę tylko wtedy, gdy klikniesz „Zapisz”.” Gdy zaloguje się konto, którego nie ma na liście dostępu w panelu Spotify, aplikacja nie pokazuje błędu technicznego: wraca na ekran logowania z komunikatem „Twoje konto nie ma jeszcze dostępu do aplikacji. Poproś właściciela o dodanie.” i nie zostawia w przeglądarce tokenu.

## Jak opublikować (Railway)

Aplikacja to strona statyczna. Railway pobiera kod z GitHub, uruchamia `npm run build` i podaje gotowe pliki z folderu `dist`. Railway sam rozpoznaje projekt Vite, więc w repozytorium nie ma osobnego pliku z konfiguracją Railway.

**Najważniejsze:** zmienne `VITE_…` Vite wpisuje do kodu strony **w chwili budowania**. Plik `.env` nie trafia do GitHub, więc Railway go nie widzi — wartości trzeba wpisać w Railway. Bez nich Spotify dostaje pusty `client_id` i logowanie kończy się błędem.

**1. Publiczny adres.** W Railway otwórz usługę → **Settings** → **Networking**. Jeśli nie ma adresu, kliknij **Generate Domain**. Dostaniesz adres w postaci `https://<nazwa>.up.railway.app`.

**2. Zmienne.** W tej samej usłudze otwórz zakładkę **Variables** → **New Variable** i dodaj trzy:

```
VITE_SPOTIFY_CLIENT_ID=<Client ID z panelu Spotify for Developers>
VITE_SPOTIFY_REDIRECT_URI=https://<nazwa>.up.railway.app/
VITE_TRYB_ATRAPY=nie
```

Adres powrotu kończy się ukośnikiem `/` i musi być taki sam jak w panelu Spotify co do znaku. Client ID nie jest sekretem (i tak trafia do kodu strony), ale nie wpisuj go do repozytorium. Sekretu aplikacji (Client Secret) **nie wpisuj nigdzie** — aplikacja go nie potrzebuje.

**3. Nowe budowanie.** Po zapisaniu zmiennych Railway sam zbuduje stronę od nowa. Jeśli tego nie zrobi: zakładka **Deployments** → menu (⋮) przy ostatnim wdrożeniu → **Redeploy**. Samo „Restart” nie wystarczy, bo zmienne wchodzą do strony tylko przy budowaniu.

**4. Adres powrotu w Spotify.** Panel Spotify for Developers → Twoja aplikacja → **Settings** → **Edit** → **Redirect URIs**: dopisz `https://<nazwa>.up.railway.app/` obok `http://127.0.0.1:5173/` i kliknij **Save**. Oba adresy zostają — lokalny do pracy na komputerze, publiczny dla opublikowanej wersji.

**5. Lista dostępu.** Panel Spotify → aplikacja → **Settings** → **Users Management**: dodaj konto każdej osoby (imię i adres e-mail konta Spotify), najwyżej 5 razem z Tobą. Adresy e-mail zostają w panelu — nie wpisuj ich do repozytorium.

**Co sprawdzić, gdy logowanie z publicznego adresu nie działa:**
- Spotify pisze o brakującym albo błędnym `client_id` (np. „Missing required parameter: client_id”, „INVALID_CLIENT”) → zmienna `VITE_SPOTIFY_CLIENT_ID` w Railway jest pusta, ma literówkę albo strona nie została zbudowana od nowa po jej dodaniu (krok 3).
- Spotify pisze „INVALID_CLIENT: Invalid redirect URI” → adres w `VITE_SPOTIFY_REDIRECT_URI` różni się od wpisanego w panelu Spotify (często brakujący `/` na końcu albo `http` zamiast `https`). Popraw jeden z nich i zbuduj stronę od nowa.
- Po zalogowaniu wracasz na ekran logowania z komunikatem „Twoje konto nie ma jeszcze dostępu do aplikacji…” → tego konta nie ma na liście w panelu Spotify (krok 5).
- Strona pokazuje fikcyjne konta „Użytkownik A / Użytkownik B” → `VITE_TRYB_ATRAPY` w Railway ma wartość `tak`; zmień na `nie` i zbuduj od nowa.

**Jak sprawdzić publikację ręcznie (F08-KA1, KA2, KA5, KA6):**
1. Otwórz publiczny adres i zaloguj się swoim kontem — powinieneś trafić na ekran „Playlisty” ze swoimi playlistami.
2. Poproś osobę z listy dostępu, żeby zalogowała się na swoim komputerze — powinna widzieć tylko swoje playlisty i swoją nazwę konta.
3. Na publicznym adresie naciśnij Ctrl+U (źródło strony), otwórz plik `.js` podlinkowany w źródle i wyszukaj (Ctrl+F) słowa `secret` i `token`. Nie powinno być żadnej wartości sekretu ani tokenu — dopuszczalne są tylko nazwy w kodzie, np. `access_token`.
4. Gdy dodasz w panelu Spotify 4 znajome osoby, każda loguje się bez komunikatu o braku dostępu. Szóstego konta panel nie pozwoli dodać — ono po zalogowaniu dostaje komunikat o braku dostępu.

Przed udostępnieniem aplikacji innym osobom: bramka prawdziwych danych odhaczona z datą (specyfikacja, sekcja 7) i `npm test` przechodzi (w tym N6).

## Dokumentacja
- Brief, prototyp i testy prototypu: docs/brief.md, prototyp/prototyp_v4.html, docs/wnioski-z-testow.md
- Wygląd: design.md
- Specyfikacja i karty funkcji: docs/specyfikacja.md, docs/funkcje/
- Plan techniczny: docs/plan.md
- Raporty weryfikacji: docs/weryfikacja/
- Testy aplikacji z ludźmi: docs/wnioski-z-testow-aplikacji.md
- Wnioski z pracy z agentem: `.trail/learnings/` (Trail-code)
