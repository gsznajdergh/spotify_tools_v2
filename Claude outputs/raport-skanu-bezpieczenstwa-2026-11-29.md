# Raport skanu bezpieczeństwa · Spotify tools

**Data:** 29.11.2026 · **Kto:** agent (Claude) · **Podstawa:** checklista 12 sprawdzeń z M4 · P2 i `docs/protokol-audytu-bezpieczenstwa.md`
**Tryb:** tylko odczyt. Nie zmieniłem żadnego pliku w projekcie, w repozytorium, w Spotify ani w Railway.

To jest **deklaracja agenta**, nie dowód. Sprawdzenia 3, 4 i 7 z perspektywy obcej osoby właściciel wykonuje sam (P2, sekcja 01).

## Z jakiej roli sprawdzałem

| Źródło | Rola / perspektywa | Co obejmuje |
|---|---|---|
| Kopie plików z folderu `spotify_tools_v2` na komputerze właściciela (bez `.env`) | właściciel, kopia robocza | `src/`, `index.html`, `.gitignore`, `.env.example`, ustawienia `.claude/`, wybrane testy i dokumenty |
| Anonimowy klon `github.com/gsznajdergh/spotify_tools_v2`, wszystkie gałęzie (`master`, `dev`, `test`, `prod`), 42 commity | **obca osoba** (repozytorium jest publiczne, klon bez logowania) | pełna historia commitów |
| Spotify, Railway, opublikowana strona | **nie sprawdzałem** | zero zapytań do API, zero logowań, zero wejść na stronę |

Kod w kopii roboczej i na GitHub (commit `274c198`) jest ten sam. Dwa pliki różnią się tylko końcami linii (`.gitignore`, `src/spotify/playlisty.js`).

## Znaleziska

Waga: **ważne** = może dać dostęp do danych lub kont, **drobne** = zwiększa skutki innego błędu, **info** = do świadomej decyzji.

| Nr | Spr. | Waga | Plik i linia | Na czym polega ryzyko | Rola |
|---|---|---|---|---|---|
| Z1 | 8 | info | repozytorium `gsznajdergh/spotify_tools_v2` (publiczne); metadane commitów | Repozytorium jest publiczne: cały kod i historię przeczyta każdy bez logowania. Każdy przyszły sekret w commicie stanie się publiczny od razu, a nie dopiero po wycieku. W metadanych wszystkich 42 commitów jest prywatny adres e-mail autora (domena `gmail.com`; wartości nie przepisuję), widoczny dla każdego. | obca osoba (anonimowy klon) |
| Z2 | 10 | drobne | `index.html` (brak polityki CSP); `src/spotify/odtwarzacz.js:23` | Strona nie ma polityki Content-Security-Policy. Skrypt SDK z `sdk.scdn.co` jest ładowany bez sprawdzenia skrótu (SRI) i działa w tej samej stronie co token. Gdyby ten skrypt został podmieniony albo na stronę trafił wstrzyknięty kod, mógłby odczytać token z `sessionStorage`. SDK jest Spotify i jest potrzebne (F07), więc to ryzyko przyjęte, ale bez CSP nie ma drugiej linii obrony. Nagłówki z Railway mogą to zmieniać — patrz „Czego nie sprawdziłem”. | właściciel (kod) |
| Z3 | 4 / 7 | drobne | `src/spotify/logowanie.js:277` | W `sessionStorage` leży też **token odnawiania**, który żyje długo. Po kradzieży (np. przez Z2) daje dostęp do konta do czasu odebrania aplikacji uprawnień w ustawieniach Spotify, a nie tylko na godzinę. Wylogowanie i zamknięcie karty go usuwają (`logowanie.js:464–476`). | właściciel (kod) |
| Z4 | 7 | info | `src/spotify/logowanie.js:56, 66, 68–76` | Aplikacja prosi o 10 uprawnień, w tym zapis: `playlist-modify-private`, `playlist-modify-public`, `user-library-modify`, `user-modify-playback-state`, oraz `user-read-email`. Wszystkie są uzasadnione w kodzie i w specyfikacji (sekcja 7; `docs/plan.md` D17, D36f, D39f). Skutek: wyciek tokenu pozwala zmienić **wszystkie** playlisty i Polubione zalogowanej osoby oraz odczytać jej e-mail, którego aplikacja sama nie potrzebuje. | właściciel (kod) |
| Z5 | 6 / 8 | info | historia: `Claude outputs/e4.png`, `Claude outputs/e4b.png` (dodane w `d60f0ca`, usunięte w `a1f660e`) | Zrzuty ekranu zostały w publicznej historii. Obejrzałem oba: pokazują atrapę (Użytkownik A, fikcyjne utwory), bez prawdziwych danych. Wniosek na przyszłość: zrzut z prawdziwego konta wrzucony tak samo zostałby w historii także po usunięciu. | obca osoba (anonimowy klon) |
| Z6 | 1 | info | `src/spotify/odtwarzacz.js:59` | Jedyne wywołanie `console` w kodzie: błąd odsłuchu wypisuje nazwę, treść i kod statusu błędu, bez tokenu. Zgodne z N3, o ile treść błędu z SDK nie zawiera tokenu (tego nie da się sprawdzić bez prawdziwego konta). | właściciel (kod) |

## Sprawdzenia bez znalezisk

| Spr. | Co sprawdziłem | Wynik | Rola |
|---|---|---|---|
| 1 | W `src/` i całej historii szukałem `client_secret`/`CLIENT_SECRET`, `sb_secret_`, kluczy `eyJ…`, tokenów Spotify (`BQ…`/`AQ…`), ciągów 32 znaków hex, `Bearer …`, `api_key`. | Brak sekretów. Trafienia `client_secret` to tylko wzorce w testach i dokumentach weryfikacji; jedno trafienie `AQ…` to metadane obrazu w `public/spotify-logo-zielone.svg`. Kod czyta tylko `VITE_SPOTIFY_CLIENT_ID` i `VITE_SPOTIFY_REDIRECT_URI` (`logowanie.js:187, 192`), a to nie są sekrety (PKCE). | właściciel + obca osoba |
| 3 | Czy kod ma dane widoczne bez logowania i czy tryb atrapy da się włączyć z zewnątrz. | Danych konta nie ma w kodzie. Tryb atrapy zależy wyłącznie od zmiennej z chwili budowania (`src/main.js:124–126`) i nie da się go włączyć adresem URL. W paczce są tylko fikcyjne dane atrapy. | właściciel (kod) |
| 4 | Wylogowanie i zgodność `state` przy powrocie ze Spotify. | `wyloguj()` usuwa wszystkie klucze z przedrostkiem `spotify-tools.` (`logowanie.js:464–476`). Powrót z innym `state` niż zapisany nie wymienia kodu (`logowanie.js:381–384`). Token nie trafia do `localStorage` ani ciasteczek. | właściciel (kod) |
| 6 | `src/atrapa/dane-startowe.js`, adresy e-mail i identyfikatory Spotify w całej historii. | Tylko fikcyjne konta (`uzytkownik-a`, `uzytkownik-b`, `dane-startowe.js:405–422`). Jedyne adresy e-mail w historii to stopki współautora `@anthropic.com` (nie licząc metadanych z Z1). | obca osoba (anonimowy klon) |
| 7 | Wyświetlanie danych ze Spotify (nazwy cudzych obserwowanych playlist i utworów może ustawić ktoś obcy). | Każdy widok ucieka znaki `& < > "` funkcją `tekst()` (np. `e1.js:349`, `e2.js:169–171`, `e3.js:142–144`, `e4.js:291–293, 541–543`, `sciezka.js:23`, `sesja.js:110`). Nie znalazłem nieuciekniętego pola ze Spotify trafiającego do `innerHTML`. | właściciel (kod) |
| 8 | Czy `.env` był kiedykolwiek w commicie; zawartość `.gitignore`. | `.env` nie trafił do żadnego commita na żadnej gałęzi; w historii jest tylko `.env.example` bez wartości. `.gitignore` (od commita `9c468c0`) obejmuje `.env` i `.env.*`. `.claude/settings.json` blokuje agentowi odczyt i edycję `.env`. | obca osoba (anonimowy klon) |
| 10 | Zależności i skrypty zewnętrzne. | `package.json` ma tylko `vite` i `vitest` (narzędzia, nie trafiają na stronę). Zewnętrzne adresy w kodzie: `accounts.spotify.com`, `api.spotify.com`, `open.spotify.com` (link), `sdk.scdn.co` (Z2). Bez analityki, czcionek z CDN i skryptów firm trzecich. | właściciel (kod) |
| 2, 11, 12 | Baza, Storage, własna rejestracja. | Nie dotyczy: w kodzie nie ma bazy, Supabase, przechowywania plików ani własnych kont. | właściciel (kod) |

## Czego nie byłem w stanie sprawdzić i dlaczego

| Spr. | Czego | Dlaczego | Kto może sprawdzić |
|---|---|---|---|
| 1, 3 | Opublikowanej strony na Railway: paczki JS, nagłówków, odpowiedzi w Network w oknie prywatnym. | Nie znam publicznego adresu (README ma tylko szablon) i nie otwierałem strony. To jedyna prawdziwa perspektywa obcej osoby dla tych punktów. | właściciel, świeże okno prywatne |
| 2 (Z2) | Czy Railway dokłada nagłówek CSP albo inne nagłówki bezpieczeństwa. | Brak dostępu do Railway i do opublikowanej strony. | właściciel: DevTools → Network → nagłówki odpowiedzi `index.html` |
| 3 | Wartości zmiennych w Railway, w tym `VITE_TRYB_ATRAPY`. | Brak dostępu do panelu Railway. | właściciel |
| 4 | Test N6 w prawdziwej przeglądarce (A wylogowany → B zalogowany). | Tylko odczyt kodu. Testów nie uruchomiłem: w tym środowisku nie ma zainstalowanych zależności, a instalacja pakietów jest zablokowana. | właściciel: `npm test` i F01 „Jak sprawdzić ręcznie” |
| 5, 9 | Lista dostępu, tryb deweloperski i adresy powrotu w panelu Spotify for Developers. | Brak dostępu do panelu. Jest tylko deklaracja właściciela w `docs/plan.md:401` (dwa adresy powrotu: `127.0.0.1` i Railway). | właściciel |
| 6 | Czy prawdziwe dane trafiły do rozmów z agentem, logów Railway lub zrzutów poza repo. | Te miejsca są poza plikami projektu. | właściciel |
| 6 (Z6) | Czy błędy z Web Playback SDK nie zawierają tokenu w treści. | Wymaga prawdziwego konta, a AGENTS.md zabrania agentowi logowania na prawdziwe konto. | właściciel: konsola przy nieudanym odsłuchu |
| 8 | Forki i kopie repozytorium; skanowanie sekretów po stronie GitHub. | Klon anonimowy nie pokazuje forków ani alertów GitHub. | właściciel: GitHub → Insights → Forks, Settings → Security |
| — | Zawartość `.env`. | Zakaz z AGENTS.md; nie otwierałem tego pliku. | właściciel |

## Podsumowanie

Nie znalazłem sekretu w kodzie ani w historii, prawdziwych danych w repozytorium ani wyświetlania danych ze Spotify bez ucieczki znaków. 
Do decyzji właściciela: publiczne repozytorium z prywatnym e-mailem w metadanych commitów (Z1) oraz brak CSP przy tokenie w `sessionStorage` (Z2, Z3). 
Najważniejsze otwarte punkty wymagają dostępu, którego agent nie ma: opublikowana strona w oknie prywatnym (1, 3), panel Spotify (5, 9) i test N6 w przeglądarce (4).
