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
| F01 | Logowanie i wylogowanie przez Spotify | MVP-1 | do zrobienia | — |
| F02 | Playlisty i licznik niedostępnych | MVP-1 | do zrobienia | — |
| F03 | Playlista i lista utworów niedostępnych | MVP-1 | do zrobienia | — |
| F04 | Lista utworów niedostępnych | — | scalona z F03 (DEC-5) | — |
| F05 | Wyszukiwanie zamienników | MVP-1 | do zrobienia | — |
| F06 | Zapis zamiany na playliście | MVP-1 | do zrobienia | [uzupełnia: Faza C — docs/weryfikacja/F06.md] |
| F07 | Odsłuch w aplikacji przed wyborem | MVP-2 | do zrobienia | — |
| F08 | Publikacja i dostęp dla kilku osób | MVP-2 | do zrobienia | — |
| F09 | Polubione utwory | MVP-2 | do zrobienia | [uzupełnia: Faza C — docs/weryfikacja/F09.md] |

## Zmiany względem specyfikacji
- F00: krój Inter nie jest ładowany z zewnętrznego serwera z czcionkami, mimo że `design.md` go wymienia. Taki serwer widziałby adresy IP użytkowników, a `AGENTS.md` zabrania usług firm trzecich. Aplikacja używa Inter, jeśli jest w systemie, w przeciwnym razie zapasowego kroju bezszeryfowego; dołożenie Inter lokalnie opisuje sekcja „Jak uruchomić lokalnie”.
- F00: odcień akcentu wybrany przez właściciela 25.11.2026 (DEC-18 punkt 4): miętowy `#3fe0b0`, hover `#2ec79a`.

## Znane ograniczenia
- Z aplikacji korzysta najwyżej 5 osób (tryb deweloperski Spotify, DEC-14); każdą osobę dodaje ręcznie właściciel w panelu Spotify.
- Aplikacja działa tylko wtedy, gdy konto właściciela aplikacji w Spotify ma aktywne Premium (R7).
- Odsłuch wersji w aplikacji wymaga konta Spotify Premium (DEC-7).
- W Polubionych utworach nowa wersja pojawia się na górze listy, a nie na miejscu starej (A17).
- Dopasowanie po tytule może pokazać inny utwór o tym samym tytule; błędną zamianę cofa się w Spotify (R5).
- Tylko komputer i tryb ciemny; interfejs po polsku.
- Token w przeglądarce widzi każdy, kto ma dostęp do tego komputera i otwartej karty.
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
- Żeby połączyć się z prawdziwym Spotify, zmień wartość na `VITE_TRYB_ATRAPY=nie` i wpisz identyfikator aplikacji z panelu Spotify for Developers. Logowanie zaczyna działać po karcie F01.
- Plik `.env` nigdy nie trafia do repozytorium — pilnuje tego `.gitignore`, a test w `testy/f00-konfiguracja.test.js` to sprawdza.

**3. Uruchom aplikację:**

```
npm run dev
```

Otwórz **http://127.0.0.1:5173/**. Ten dokładny adres jest wymagany: Spotify nie przyjmuje już adresu `localhost`, a adres powrotu w panelu Spotify musi się zgadzać co do znaku. W trybie atrapy zobaczysz ekran „Playlisty” z 6 kafelkami: 5 własnych playlist Użytkownika A (Poranek, Trening, Wieczór, Podróże, Skupienie) i jedną cudzą obserwowaną z dopiskiem „Playlista innej osoby — nie można jej sprawdzić”. Poza trybem atrapy zobaczysz ekran logowania.

**4. Uruchom testy** — jednym poleceniem:

```
npm test
```

Testy korzystają wyłącznie z atrapy Spotify. Każde wywołanie sieci poza atrapę jest blokowane i zgłaszane jako błąd testu (niezmiennik N3).

**Dane startowe atrapy** siedzą w jednym pliku: `src/atrapa/dane-startowe.js`. Wszystkie są fikcyjne. Liczby w testach są z nich wyliczane, a nie wpisywane — dzięki temu zmiana danych nie wymaga przepisywania testów.

**Krój Inter** nie jest ładowany z cudzego serwera, żeby nie wysyłać tam adresów IP użytkowników. Jeśli nie masz go w systemie, aplikacja użyje zapasowego kroju bezszeryfowego. Żeby dołożyć Inter lokalnie: `npm i @fontsource/inter` i import w `src/style/app.css`.

**Co jeszcze nie działa po karcie F00:** logowanie przez Spotify (F01), licznik utworów niedostępnych i wskaźnik wczytywania na ekranie „Playlisty” (F02), ekrany playlisty, listy niedostępnych i wyboru zamiennika (F03, F05, F06), odsłuch (F07), Polubione utwory (F09).

## Dokumentacja
- Brief, prototyp i testy prototypu: docs/brief.md, prototyp/prototyp_v4.html, docs/wnioski-z-testow.md
- Wygląd: design.md
- Specyfikacja i karty funkcji: docs/specyfikacja.md, docs/funkcje/
- Plan techniczny: docs/plan.md
- Raporty weryfikacji: docs/weryfikacja/
- Testy aplikacji z ludźmi: docs/wnioski-z-testow-aplikacji.md
- Wnioski z pracy z agentem: `.trail/learnings/` (Trail-code)
