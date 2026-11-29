# Protokół audytu bezpieczeństwa · Spotify tools

**Podstawa:** AIDEAS Vibe Coding, M4 · P2 „Audyt bezpieczeństwa”, checklista 12 sprawdzeń (sekcja 01) i wzór uzasadnienia stawki (aneks, część B).
**Data decyzji:** 29.11.2026 · **Status:** podział ustalony, sprawdzenia jeszcze niewykonane.

## Cecha aplikacji, od której zależy podział

Spotify tools to strona statyczna na Railway. Nie ma backendu ani bazy (poziom P0, AGENTS.md). Logowanie odbywa się przez Spotify z PKCE, bez sekretu aplikacji. Token jest tylko w `sessionStorage` karty przeglądarki. Dane konta i playlist zostają w Spotify. Z aplikacji korzysta właściciel i najwyżej 4 znajomych z listy dostępu w panelu Spotify (DEC-6, DEC-14).

Checklista z P2 jest napisana dla aplikacji z Supabase. Sprawdzenia, które dotyczą Supabase, mają tu odpowiednik opisany w kolumnie „Jak u mnie”.

## Podział: 7 „zawsze”, 5 „wyrywkowo”

Checklista proponuje 8 „zawsze” i 4 „wyrywkowo”. Przenoszę sprawdzenie 2 (RLS) do wyrywkowych, bo aplikacja nie ma tabel, a więc reguły RLS nie mają czego chronić. Aneks do P2 pozwala przenieść sprawdzenie z grupy 1–8, gdy uzasadnia to cecha aplikacji. Do sprawdzenia 2 wracam, gdy pojawi się baza albo backend (wtedy też poziom ochrony rośnie do P1 i decyduje właściciel).

### Zawsze

| # | Sprawdzenie | Jak u mnie | Stawka: co się stanie i kogo dotknie |
|---|---|---|---|
| 1 | Sekret poza kodem strony i poza zmiennymi `VITE_` | W zbudowanej stronie na Railway i w zmiennych `VITE_` jest tylko `client_id`. Nie ma tam sekretu aplikacji Spotify ani tokenu (F08-KA5). | Jeśli sekret aplikacji albo token trafi do kodu strony, pobierze go każdy odwiedzający. Może wtedy działać w imieniu aplikacji i zużyć wspólny limit zapytań, a przy tokenie zmieniać playlisty właściciela. |
| 3 | Brak dostępu do danych bez logowania | Świeże okno prywatne na publicznym adresie Railway: widać tylko E0, a w Network nie ma odpowiedzi z danymi konta. W zmiennych Railway tryb atrapy (`VITE_TRYB_ATRAPY`) jest wyłączony. | Każdy, kto zna adres strony, zobaczy playlisty i nazwę konta osoby, która ostatnio pracowała w aplikacji. |
| 4 | Brak dostępu do cudzych danych | Test N6 / F01-KA6: Użytkownik A się wylogowuje, Użytkownik B loguje się na tym samym komputerze i widzi tylko swoje dane. Po wylogowaniu w `sessionStorage` nie ma kluczy `spotify-tools.*`. | Jeśli token A zostanie w przeglądarce, B przegląda playlisty A, a kliknięcie „Zapisz” zmienia prawdziwe playlisty i Polubione A. |
| 5 | Kto może się zalogować (zamiast rejestracji i logowania anonimowego) | Panel Spotify for Developers: aplikacja jest w trybie deweloperskim, a na liście dostępu jest właściciel i znajomi wpisani świadomie. Decyzję i powód zapisuję w raporcie. | Gdy lista dostępu jest szersza niż zamierzono, z aplikacji korzystają obcy na koncie Premium właściciela i zjadają wspólny limit. Utrata dostępu przez nadużycie dotknie wszystkich pięciu użytkowników. |
| 6 | Wyłącznie dane syntetyczne | `src/atrapa/dane-startowe.js` i testy zawierają tylko fikcyjne konta (Użytkownik A/B). W repo, w rozmowach z agentem i na zrzutach ekranu nie ma e-maili ani identyfikatorów kont osób z listy dostępu (F08, „Dane”). | Prawdziwe e-maile albo ID kont znajomych przeczyta agent, GitHub i każdy z dostępem do repo, a to są dane osobowe osób, które się na to nie zgodziły. |
| 7 | Żadne uprawnienie nie przepuszcza więcej, niż trzeba | Lista `UPRAWNIENIA` w `src/spotify/logowanie.js` zgadza się z sekcją 7 specyfikacji i każdy z 10 scope'ów ma powód. Zapis następuje tylko po kliknięciu „Zapisz” (N1). | Każdy zbędny scope (np. `modify` tam, gdzie wystarczy odczyt) zwiększa szkody po wycieku tokenu: ktoś wyczyści playlisty albo Polubione zalogowanej osoby. |
| 8 | Sekrety poza repozytorium, także w historii | Wyszukiwanie w GitHub i w historii commitów: żaden commit nie dodawał `.env`. `.gitignore` zawiera `.env` i `.env.*`. | Railway buduje stronę prosto z repo, więc sekret wrzucony przez właściciela albo agenta trafia od razu do publicznej strony i zostaje w historii nawet po usunięciu pliku. |

### Wyrywkowo

| # | Sprawdzenie | Kiedy | Stawka: co się stanie i kogo dotknie |
|---|---|---|---|
| 2 | RLS włączone na każdej tabeli | Gdy pojawi się baza albo backend, np. do zapisu historii zamian. | Dziś nie dotyczy, bo nie ma tabel. Gdyby agent dodał bazę bez reguł, ID kont i playlisty wszystkich użytkowników byłyby dostępne dla każdego z kluczem publikowalnym. |
| 9 | Uprawnienia tylko dla potrzebnych (u mnie: adresy powrotu w panelu Spotify) | Po zmianie hostingu albo domeny lub gdy agent dopisuje adres powrotu. | Stary albo obcy adres powrotu (np. porzucona subdomena Railway) pozwala komuś przejąć logowanie znajomego. PKCE mocno to ogranicza, dlatego wystarczy sprawdzać wyrywkowo. |
| 10 | Coś, co omija zabezpieczenia (u mnie: zewnętrzne skrypty na stronie) | Gdy agent doda bibliotekę albo skrypt z zewnątrz. Dziś jest tylko Web Playback SDK Spotify i nie ma zależności runtime. | Obcy skrypt na stronie czyta token z `sessionStorage` i może zmieniać playlisty każdego, kto otworzy aplikację. |
| 11 | Pliki użytkowników w Storage | Gdy aplikacja zacznie przechowywać pliki, np. eksport playlist. | Dziś nie dotyczy. Publiczny plik z eksportem pobrałby każdy, kto zna jego adres. |
| 12 | Potwierdzanie e-maila i ważność linków | Gdy aplikacja dostanie własne konta. | Stawka niska: aplikacja nie ma rejestracji, a weryfikacją kont zajmuje się Spotify. |

## Następny krok

Wykonać sprawdzenia „zawsze” i zapisać wyniki według wzoru raportu z P2, sekcja 06: kto i kiedy, co i z jakiej roli, kroki, wynik oczekiwany i obserwowany, poprawka z commitem i ponownym testem.
