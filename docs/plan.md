# Plan techniczny: Spotify tools
Faza A · wersja 1 · 23.11.2026 · poziom Najwyższy
Źródła: `AGENTS.md`, `docs/specyfikacja.md` (sekcje 3, 6, 7, 8, 9, 13), wszystkie karty w `docs/funkcje/`, `design.md` 1.1, aktualna dokumentacja Spotify for Developers sprawdzona 23.11.2026 (linki przy każdym ustaleniu).

> **Status Fazy A: PASS — pytanie blokujące rozstrzygnięte 23.11.2026 (wariant a → propozycja DEC-20). Zostały 3 pytania nieblokujące (sekcja 10).**
> - Główna ścieżka MVP jest możliwa: niedostępne utwory **da się** wiarygodnie wykryć (R1 rozstrzygnięte na TAK, sekcja 2.2).
> - Odsłuch w przeglądarce jest możliwy i **nie** wymaga uprawnienia do e-maila (R8 rozstrzygnięte, sekcja 2.7).
> - Jedno kryterium akceptacji (F06-KA1, część o powtórzonym utworze na „Podróżach”) wymagało decyzji, bo Spotify nie potrafi usunąć jednego z dwóch identycznych utworów z playlisty (sekcja 2.4). Właściciel wybrał wariant (a): jedna zamiana obejmuje wszystkie wystąpienia na tej playliście. Zmiany w specyfikacji i kartach czekają na zgodę (sekcja 10).
> - Nazwa „Spotify tools” jest wprost sprzeczna z aktualnymi wytycznymi marki Spotify (sekcja 2.12, pytanie P2). To decyzja produktowa, nie techniczna.
> - Kodu nie ma: Faza A go nie pisze. Budowa rusza od karty F00.

---

## 1. Przegląd specyfikacji (PASS / WARNING / FAIL)

Sprawdzałem: kompletność, spójność wewnętrzną, zgodność kart ze specyfikacją i `design.md`, wykonalność kryteriów akceptacji.

| Nr | Obszar | Werdykt | Uzasadnienie |
|---|---|---|---|
| P1 | Cel, użytkownicy, zakres MVP (sekcje 1–3) | PASS | Główna ścieżka opisana tak samo w sekcji 3, sekcji 5, README i karcie F06. Listy „W MVP” i „Później” rozdzielone, każda pozycja ma źródło. |
| P2 | Wnioski z testów (sekcja 2) | PASS | W1 i W2 mają obserwację, interpretację, decyzję (DEC-1, DEC-2) i miejsce w kartach. Niepotwierdzone założenie z briefu uczciwie oznaczone jako R3. |
| P3 | Ekrany i ścieżki (sekcja 5) | PASS | E0–E4 zgodne z kartami i `design.md` sekcja 13. Oba warianty powrotu po zapisie (E2 i E3) opisane spójnie. |
| P4 | Model danych (sekcja 6) | PASS | Każde pole ma typ, kategorię i właściciela. Pola, których Spotify już nie zwraca, nie są w modelu — poza jednym skutkiem ubocznym, patrz P12. |
| P5 | Ochrona danych, niezmienniki (sekcja 7) | PASS | Poziom P0 uzasadniony, N1–N6 i N2a mają konkretne testy. Bramka prawdziwych danych jest wykonalna w całości. |
| P6 | Wymagania ogólne i `design.md` (sekcja 9) | WARNING (rozstrzygnięte 25.11.2026: F03-KA8 i F05-KA6) | Wymagania są spójne, ale **atrybucja Spotify nie ma gospodarza**: sekcja 9 i `design.md` sekcja 11 jej wymagają, a żadna karta nie ma na nią kryterium akceptacji (szczegóły 2.12, pytanie P4). |
| P7 | Karty F00–F09 (sekcja 10, `docs/funkcje/`) | WARNING | Wszystkie karty mają cel, zachowanie, dane, kryteria, przypadki brzegowe, ochronę danych, „Poza zakresem” i „Do przeczytania”. Jedno kryterium niewykonalne (F06-KA1, pytanie P1); jedno zmienia oczekiwaną wartość w trakcie budowy (F02-KA1, patrz P9). |
| P8 | Decyzje i założenia (sekcja 11) | PASS | DEC-1–DEC-19 mają datę, źródło i wskazanie, co zmieniają. A1–A19 zaakceptowane. Łańcuch DEC-4 → DEC-10 → DEC-17 i DEC-13 → DEC-14 jest czytelny. |
| P9 | Testy, których oczekiwany wynik się zmienia | WARNING | F02-KA1 oczekuje licznika 12, a „po F09 ten test oczekuje 14”. `AGENTS.md` zabrania zmieniania oczekiwanego wyniku istniejącego testu. Zmiana jest z góry dopuszczona w karcie, więc to nie sprzeczność, ale żeby nie wyglądała na obejście reguły, plan liczy oczekiwaną wartość z danych startowych, a nie z liczby wpisanej w test (sekcja 8). |
| P10 | Ryzyka (sekcja 12) | PASS | R1–R9 mają skutek i działanie ograniczające. Po Fazie A: R1 i R8 zamknięte, R4 i R7 potwierdzone, R2 i R5 bez zmian, R3 i R6 bez zmian, R9 zaostrzone (2.12). |
| P11 | Budżet czasu (sekcja 3, DEC-17, R6) | WARNING | 5 h 50 min przy 6 h to zapas ok. 10 min, co specyfikacja sama nazywa ryzykiem R6. Po Fazie A doszły trzy rzeczy, których szacunek nie obejmował: obsługa powtórzonych utworów w F06, rezygnacja ze zbiorczego odczytu utworów w F02/F05 i atrybucja Spotify. Realny szacunek to ok. 6 h 40 min (sekcja 7). |
| P12 | Zgodność z aktualnym API Spotify | WARNING (rozstrzygnięte) | Spotify nie udostępnia operacji „podmień utwór na tej pozycji”, a usuwanie działa po adresie utworu, nie po numerze pozycji. Dla 10 z 12 niedostępnych pozycji to bez znaczenia; dla powtórzonego utworu na „Podróżach” (pozycje 15 i 25) F06-KA1 był niewykonalny tak, jak jest zapisany — rozstrzygnięte wariantem (a), propozycja DEC-20 (2.4, sekcja 10). |
| P13 | Drobne nieścisłości w dokumentach | WARNING | `design.md` sekcja 13 odsyła do `SPEC.md`, a plik nazywa się `docs/specyfikacja.md`. Sekcja 13 specyfikacji i karty F00/F01 mówią o „adresie lokalnym” jako adresie powrotu — Spotify nie przyjmuje już `localhost` (2.8). `docs/brief.md` i `prototyp/prototyp_v4.html` są wymienione w `AGENTS.md`, README i sekcji 13, ale nie ma ich w repozytorium. |

**Werdykt całości: PASS po decyzji właściciela.** Specyfikacja jest kompletna i wewnętrznie spójna; to dobra podstawa do budowy. Jedyne pytanie, które zmieniało zachowanie widziane przez użytkownika (P1), właściciel rozstrzygnął 23.11.2026. Zmian w specyfikacji i kartach nie wprowadzam sam — dokładne brzmienie jest w sekcji 10 i czeka na zgodę (`AGENTS.md`, „Sposób pracy”).

---

## 2. Sprawdzenie decyzji dla Fazy A w dokumentacji Spotify

Stan dokumentacji na 23.11.2026. Każdy punkt ma numer z sekcji 8 specyfikacji.

### 2.1 Sposób logowania, token, wygaśnięcie (punkt 1)
**Ustalenie.** Dla aplikacji w przeglądarce bez sekretu właściwym sposobem jest Authorization Code z PKCE — dokumentacja wprost zaleca go dla aplikacji jednostronicowych i wszędzie, gdzie nie da się bezpiecznie przechowywać sekretu. Odpowiedź zawiera token odnawiania, więc sesję można przedłużyć bez ponownego logowania. Dokumentacja nie podaje twardej długości życia tokenu, tylko pole `expires_in`; poradnik odtwarzacza wspomina o godzinie. Implicit Grant jest oznaczony jako przestarzały.
**Źródło:** https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow
**Decyzja planu (D1).** PKCE, bez żadnego elementu serwerowego → poziom ochrony zostaje **P0**, specyfikacja nie wraca do właściciela z tego powodu (sekcja 7, zasada 4).
**Decyzja planu (D2).** `code_verifier` oraz token dostępu i odnawiania trzymamy w `sessionStorage` tej karty przeglądarki — nigdy w `localStorage`, nigdy w adresie strony, nigdy w ciasteczku. `sessionStorage` ginie wraz z zamknięciem karty, co jest dokładnie tym, czego wymaga A10, a „Wyloguj” czyści go jawnie (N6). Token w pamięci samego skryptu byłby bezpieczniejszy, ale wymuszałby ponowne logowanie po każdym odświeżeniu strony, czego karta F01 nie przewiduje.
**Skutek dla F01-KA5.** Wybieramy wariant „aplikacja odnawia token bez utraty bieżącego ekranu”, a dialog „Sesja wygasła. Zaloguj się ponownie.” zostaje jako zachowanie awaryjne, gdy odnowienie się nie uda. Wybór na E4 nigdy nie jest wysyłany bez ponownego kliknięcia „Zapisz”.

### 2.2 Wykrywanie niedostępnego utworu — R1, najważniejsze pytanie Fazy A (punkt 2)
**Ustalenie — R1 rozstrzygnięte na TAK.** Z obiektu utworu w trybie deweloperskim usunięto `available_markets`, `linked_from` i `popularity`, ale pola **`is_playable` i `restrictions` zostały**: nie ma ich na liście zmian, a dokumentacja utworu, pozycji playlisty i Polubionych nadal je opisuje. `is_playable` znaczy „utwór da się odtworzyć w danym kraju”, a `restrictions.reason` podaje powód (`market`, `product`, `explicit`).
**Warunek konieczny.** `is_playable` pojawia się tylko wtedy, gdy zapytanie podaje parametr `market` — samo użycie tokenu użytkownika nie wystarcza. Bez `market` i bez kraju konta treść jest uznawana za niedostępną, co dałoby fałszywie szare wszystko.
**Źródła:** https://developer.spotify.com/documentation/web-api/references/changes/february-2026 · https://developer.spotify.com/documentation/web-api/reference/get-playlists-items · https://developer.spotify.com/documentation/web-api/concepts/track-relinking
**Decyzja planu (D3).** Przy każdym odczycie utworów podajemy `market` = kraj konta odczytany raz z `GET /me` (pole `country`). Wartość `from_token` zostaje jako zapas, jeśli kraj z `GET /me` byłby pusty.
**Decyzja planu (D4).** „Niedostępny” = `is_playable` jest `false`. Dodatkowo zapisujemy `restrictions.reason`, ale go nie pokazujemy. Powód ma znaczenie: `market` to klasyczny szary utwór, a `product` i `explicit` to blokady wynikające z rodzaju konta albo filtra treści dla dorosłych — tam zamiana wersji niczego nie naprawi. W MVP traktujemy wszystkie trzy tak samo (tak jak aplikacja Spotify, która wszystkie wyszarza), a powód zbieramy, żeby po testach na prawdziwym koncie dało się ocenić, czy trzeba je rozdzielić.
**Skutek dla F02.** Punkt 5 karty F02 („sposób wykrywania ustala Faza A”) jest rozstrzygnięty: `is_playable` z odpowiedzi playlisty, bez żadnego dodatkowego zapytania o utwór.

### 2.3 Wyszukiwanie wersji (punkt 3)
**Ustalenie.** `GET /search` został, ale w trybie deweloperskim `limit` ma maksimum **10** i wartość domyślną **5** (było 50 i 20); więcej wyników bierze się przez `offset`. Parametr `market` działa i filtruje wyniki do treści dostępnych w kraju konta.
**Źródła:** https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide · https://developer.spotify.com/documentation/web-api/reference/get-track
**Decyzja planu (D5).** Zapytanie: `type=track`, `market=<kraj konta>`, `limit=10`, zapytanie tekstowe `track:"<tytuł bazowy>" artist:"<pierwszy wykonawca>"`. Tytuł bazowy to tytuł po obcięciu dopisków z A3. Bierzemy najwyżej **3 strony** (30 wyników) na jedno szukanie; jeśli po nich nie ma 5 dostępnych wersji, pokazujemy tyle, ile jest.
**Decyzja planu (D6).** Tryb awaryjny z A3 (ten sam tytuł, inny wykonawca) to **drugie** zapytanie, bez `artist:`, uruchamiane tylko wtedy, gdy pierwsze nie dało ani jednej wersji. W najgorszym razie jedno wejście na E4 to 6 zapytań.
**Skutek dla F05-KA3.** Ponieważ `market` sam odfiltrowuje treści niedostępne, na prawdziwym koncie niedostępne wersje zwykle w ogóle nie wrócą. Filtr w kodzie (`is_playable !== false`) zostaje mimo to — F05-KA3 sprawdzamy na atrapie, która celowo zwraca wersje niedostępne.

### 2.4 Zamiana na tej samej pozycji — punkt, w którym jest FAIL (punkt 4)
**Ustalenie.** Spotify nie ma operacji „podmień utwór na pozycji N”. Są trzy osobne:
- `POST /playlists/{id}/items` — dodaje utwory, przyjmuje `position` liczony od zera, do 100 naraz, zwraca `snapshot_id`;
- `DELETE /playlists/{id}/items` — usuwa, przyjmuje **tylko `uri`** (pole `items`, do 100 obiektów) i opcjonalnie `snapshot_id`; pola `positions` nie ma w dokumentacji i jest ignorowane, gdy się je wyśle;
- `PUT /playlists/{id}/items` — albo zmiana kolejności, albo **nadpisanie całej zawartości** playlisty, najwyżej 100 adresami.

Skutek: usunięcie po adresie utworu usuwa **wszystkie** jego wystąpienia na playliście. Potwierdzają to zarówno dokumentacja (brak `positions`), jak i zgłoszenie w społeczności deweloperów Spotify, w którym autor narzędzia do usuwania duplikatów opisuje obejście: usunąć wszystkie wystąpienia, a potem dodać z powrotem te, które mają zostać. `PUT` nie jest wyjściem: nadpisuje playlistę, ogranicza się do 100 utworów i zniszczyłby daty dodania pozostałych pozycji.
**Źródła:** https://developer.spotify.com/documentation/web-api/reference/add-items-to-playlist · https://developer.spotify.com/documentation/web-api/reference/remove-items-playlist · https://developer.spotify.com/documentation/web-api/reference/reorder-or-replace-playlists-tracks · https://community.spotify.com/t5/Spotify-for-Developers/Positions-field-in-JSON-body-is-ignored-when-removing-tracks/td-p/6044424
**Decyzja planu (D7) — przypadek zwykły, 10 z 12 pozycji.** Zamiana to dwa wywołania w stałej kolejności: najpierw `POST` nowej wersji na numer pozycji niedostępnego utworu, potem `DELETE` niedostępnego po adresie. Ta kolejność jest celowa — jeśli drugi krok zawiedzie, użytkownik ma na playliście jeden utwór za dużo, a nie jeden za mało. To ta sama ochrona, którą N2a nakazuje dla Polubionych.
**Skutek dla N2.** Punkt 3 karty F06 i N2 mówią o „jednej operacji”. Technicznie jedna operacja nie istnieje. Rozumiem to jako „jedna zamiana z punktu widzenia użytkownika, zapisywana w kolejności dodaj→usuń”, i tak to zbuduję; samego N2 nie zmieniam — sprawdzalny wynik (dokładnie jedna pozycja zmieniona, numer ten sam, reszta bez zmian) zostaje bez żadnej zmiany.
**Decyzja planu (D8) — przypadek powtórzonego utworu, pozycje 15 i 25 na „Podróżach”.** Właściciel wybrał 23.11.2026 wariant (a): jedna zamiana obejmuje **wszystkie wystąpienia tego samego niedostępnego utworu na tej samej playliście**. Zapis to wtedy `POST` wybranej wersji na każdą z tych pozycji — osobne wywołanie na każdą, w kolejności od najwyższego numeru w dół — i **jedno** `DELETE` starego adresu. Nic nie może się zgubić w połowie, bo usunięcie wszystkich wystąpień jest tu zamierzone, a nie skutkiem ubocznym. Odrzucone: (b) trzeci krok przywracający usunięty utwór — ryzyko utraty drugiego wystąpienia i zmiana daty dodania; (c) powtórzone utwory poza zakresem MVP. Skutek dla dokumentów: A7, N2, N4, F03-KA4 i F06-KA1 wymagają nowego brzmienia — sekcja 10.
**Brzmienie D8 poprawione 26.11.2026 za zgodą właściciela (sesja F06).** Pierwotnie stało tu „jedno wywołanie, `uris` powtarzane”. Tak zapisana zamiana nie daje wyniku wymaganego przez F06-KA1 i N2 — powód, sprawdzenie na atrapie i to, co zbudowano, są w decyzji D30f (sekcja 9). Sama decyzja właściciela z 23.11.2026, czyli wariant (a), zostaje bez zmian; poprawione jest tylko to, jak zapis wykonujemy.

### 2.5 Wykrywanie zmiany playlisty od wczytania — A5 (punkt 4, druga połowa)
**Ustalenie.** `GET /playlists/{id}` nadal zwraca `snapshot_id`, `owner`, `collaborative` i `public`, a `DELETE /playlists/{id}/items` przyjmuje `snapshot_id` i sprawdza go przed zmianą. `POST` go nie przyjmuje.
**Źródła:** https://developer.spotify.com/documentation/web-api/reference/get-playlist · https://developer.spotify.com/documentation/web-api/reference/remove-items-playlist
**Decyzja planu (D9).** Przed zapisem pobieramy `GET /playlists/{id}?fields=snapshot_id` i porównujemy z wartością z wczytania. Różnica → nie zapisujemy, wczytujemy playlistę ponownie, komunikat z F06-KA4. Zgodność → `POST`, a potem `DELETE` z `snapshot_id` zwróconym przez `POST`, żeby i drugi krok był zabezpieczony. Koszt zapisu: 3 wywołania.
**Decyzja planu (D10).** „Możliwa edycja” = `owner.id` równe identyfikatorowi z `GET /me` **albo** `collaborative` równe `true`. To jedyne źródło prawdy dla N5 i A2; sprawdzamy je po stronie aplikacji przed wysłaniem czegokolwiek (F06-KA7).

### 2.6 Limity, skala, strategia wczytywania — R4 (punkt 5)
**Ustalenie.** Limit zapytań liczy się w **ruchomym oknie 30 sekund** i dotyczy całej aplikacji; Spotify **nie publikuje liczby** dla trybu deweloperskiego. Przy przekroczeniu wraca kod 429 z nagłówkiem `Retry-After` w sekundach. Od 23.07.2026 przydział w trybie deweloperskim liczy się **na konto dewelopera**, czyli wspólnie dla wszystkich jego identyfikatorów aplikacji; limit identyfikatorów wzrósł z 1 do 25. Przekroczenie przydziału poznaje się po treści odpowiedzi 429 z `"reason": "QUOTA_EXCEEDED"`, co da się odróżnić od zwykłego przekroczenia tempa.
**Źródła:** https://developer.spotify.com/documentation/web-api/concepts/rate-limits · https://developer.spotify.com/blog/2026-07-23-web-api-quota-updates
**Ustalenie dodatkowe, którego specyfikacja nie zna.** Usunięto **zbiorcze** pobieranie utworów (`GET /tracks`, `GET /albums`, `GET /artists`); zostały wersje dla jednego elementu. To znaczy, że każde uzupełnianie danych utwór po utworze kosztuje jedno zapytanie na utwór, czyli przy 12 000 utworów jest nie do użycia.
**Decyzja planu (D11).** Wszystko, czego potrzebuje licznik i E2, bierzemy z odpowiedzi playlisty: `GET /playlists/{id}/items` z `market`, `limit=50` i parametrem `fields`, który obcina odpowiedź do potrzebnych pól. **Zero** zapytań o pojedyncze utwory w F02 i F03.
**Szacunek jednego pełnego sprawdzenia (40 playlist po 300 utworów, 500 Polubionych):** `GET /me` 1 + `GET /me/playlists` 1 + 40 × 6 stron = 240 + Polubione 10 → **ok. 252 zapytania**, wysyłane po 2–3 równolegle. Jedno wejście na E4: 1–6. Jeden zapis: 3. Ponieważ Spotify nie podaje liczby, planu nie opieramy na żadnym założonym limicie: honorujemy `Retry-After`, a przy `QUOTA_EXCEEDED` pokazujemy komunikat bez ponawiania.
**Decyzja planu (D12).** Wskaźnik postępu z A6 liczymy w playlistach („Sprawdzono 12 z 40 playlist”), bo tak brzmi tekst w karcie F02 i w `design.md` sekcja 13.

### 2.7 Odsłuch w przeglądarce — R8 (punkt 7)
**Ustalenie — R8 rozstrzygnięte na TAK.** Web Playback SDK działa i wymaga konta Premium (abonamenty tylko mobilne są wyłączone); obsługiwane przeglądarki to Chrome, Firefox, Safari i Microsoft Edge na macOS, Windows i Linuksie, czyli dokładnie zestaw z sekcji 8. Potrzebne uprawnienie to `streaming`, opisane jako „dostępne obecnie dla Web Playback SDK”, z wymogiem konta Premium. **Uprawnienia do e-maila nie wymaga** — ani strona uprawnień, ani dokumentacja odtwarzacza nie wiążą `streaming` z `user-read-email`. Rodzaj konta (Premium) czyta się z `GET /me` (pole `product`), do czego służy `user-read-private`.
**Źródła:** https://developer.spotify.com/documentation/web-playback-sdk · https://developer.spotify.com/documentation/web-api/concepts/scopes
**Czego dokumentacja nie mówi.** Nie pisze, co się stanie z muzyką grającą na innym urządzeniu użytkownika. SDK tworzy w przeglądarce nowe urządzenie Spotify Connect, a odtworzenie na nim w praktyce przenosi odtwarzanie — czyli muzyka na telefonie najprawdopodobniej zamilknie. Tego nie potwierdzę w dokumentacji ani na atrapie; to jedyna część R8, która zostaje otwarta (pytanie P3, nieblokujące).
**Uwaga do N3.** SDK ładuje skrypt z `https://sdk.scdn.co` i strumieniuje z serwerów treści Spotify, czyli z domen Spotify, ale **nie** z `api.spotify.com`. Test N3 (F06-KA9, F07) musi dopuszczać listę domen Spotify, a nie jeden adres, inaczej po F07 zacznie wypadać.
**Uwaga do licencji.** Dokumentacja SDK zastrzega, że nie wolno go używać w projektach komercyjnych bez pisemnej zgody Spotify. Nasz projekt jest osobisty i niekomercyjny, więc warunek jest spełniony; warto go pamiętać, gdyby kiedyś się to zmieniło.

**Zmiana kierunku z 28.11.2026 — cofnięta tego samego dnia.** Pierwsza wersja F07 grała wbudowanym odtwarzaczem w ramce (D33f); właściciel ją odrzucił i wskazał `prototyp/prototyp_v5.html` jako wzór. Prototyp gra przez Web Playback SDK z własnym paskiem, więc ta sekcja znów obowiązuje w całości (D36f). **Uzupełnienie Fazy A:** start odtwarzania na urządzeniu SDK (`PUT /me/player/play`) wymaga uprawnienia `user-modify-playback-state` i konta Premium — źródło: https://developer.spotify.com/documentation/web-api/reference/start-a-users-playback. Faza A tego nie wychwyciła (patrz 2.13). **Drugie uzupełnienie (28.11.2026, D39f):** na prawdziwym koncie SDK odmówił działania bez `user-read-email`. Oficjalna dokumentacja SDK nie wymienia uprawnień, ale moderatorzy forum Spotify for Developers podają jako wymagane `streaming`, `user-read-email` i `user-read-private` — źródła: https://community.spotify.com/t5/Spotify-for-Developers/Authentication-error-Invalid-token-scopes/td-p/6596898 · https://community.spotify.com/t5/Spotify-for-Developers/Token-problem/m-p/5620560. Ustalenie Fazy A „uprawnienia do e-maila nie wymaga” jest więc błędne.

### 2.8 Uruchomienie lokalne, adresy powrotu, hosting (punkt 8)
**Ustalenie — poprawka do sekcji 13 specyfikacji.** `localhost` **nie jest już dopuszczalnym** adresem powrotu. Trzeba podać wprost adres pętli zwrotnej: `http://127.0.0.1:PORT` albo `http://[::1]:PORT`. Dla adresów innych niż pętla zwrotna wymagany jest HTTPS. Zarejestrowany adres musi się zgadzać dokładnie; jedyny wyjątek to numer portu dla adresu pętli zwrotnej.
**Źródło:** https://developer.spotify.com/documentation/web-api/concepts/redirect_uri
**Decyzja planu (D13).** Adres lokalny: `http://127.0.0.1:5173/`. Adres publiczny po F08: `https://<nazwa>.vercel.app/`. Oba trzeba wpisać w panelu Spotify (zadania właściciela 4 i 8). README opisze to tym adresem, nie słowem „localhost”.
**Decyzja planu (D14).** Żadnego elementu serwerowego: Vite do pracy lokalnej, statyczny wynik `vite build` na hosting. Poziom ochrony zostaje P0.

### 2.9 Atrapa Spotify (punkt 9)
**Decyzja planu (D15).** Atrapa podstawia `fetch`, a nie warstwę wyżej. Dzięki temu kod aplikacji w testach jest dokładnie tym samym kodem co na produkcji, a test „żadne wywołanie nie wychodzi poza atrapę” (F00-KA4, N3) wychodzi sam z siebie: atrapa odrzuca każdy adres, którego nie zna, i zapisuje go jako błąd testu. Dane startowe z DEC-19 leżą w jednym pliku i są jedynym źródłem liczb dla testów (patrz P9 i sekcja 8).

### 2.10 Budżet czasu Fazy A (punkt 10)
Faza A zmieściła się w założonych 45 minutach. R1 wypadło pomyślnie, więc tworzę pełny plan; R8 też, więc F07 zostaje w zakresie bez powrotu do właściciela. Zatrzymanie, które robię, wynika z pytania P1, nie z braku możliwości API.

### 2.11 Polubione utwory (punkt 11)
**Ustalenie.** Odczyt został: `GET /me/tracks` jest na liście nadal dostępnych, obsługuje `market` (więc `is_playable` działa tak samo jak na playlistach), `limit` do 50, stronicowanie przez `offset`, i zwraca `added_at` dla każdej pozycji. Zapis i usuwanie zastąpiono funkcjami ogólnymi biblioteki: `PUT /me/library`, `DELETE /me/library` i `GET /me/library/contains`, wszystkie przyjmujące adresy Spotify (`uris`) w zapytaniu, z uprawnieniami `user-library-read` i `user-library-modify`.
**Źródła:** https://developer.spotify.com/documentation/web-api/reference/get-users-saved-tracks · https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide
**Ustalenie — A17 rozstrzygnięte na NIE.** Nie ma żadnego parametru na datę polubienia; `added_at` ustawia Spotify. Pierwotnej daty **nie da się zachować**, więc warunkowa część A17 („jeśli Faza A pokaże, że da się…”) odpada, a informacja „W Polubionych utworach nowa wersja pojawi się na górze listy.” zostaje na stałe. To samo dotyczy przypadku brzegowego w karcie F09.
**Decyzja planu (D16).** F09 zapisuje tak: `GET /me/library/contains` dla wybranej wersji (obsługa A19) → `PUT /me/library` z wybraną wersją → po potwierdzeniu `DELETE /me/library` z niedostępną. Kolejność wymuszona przez N2a. Odpowiednik A5 dla Polubionych (brak `snapshot_id`) robimy przez `GET /me/library/contains` dla niedostępnego utworu bezpośrednio przed zapisem: jeśli go już nie ma, nic nie dodajemy i pokazujemy komunikat z F06-KA4.

### 2.12 Tryb deweloperski, marka, atrybucja (punkty 6 i 8; R7, R9)
**Ustalenie — R7 potwierdzone co do słowa.** „Do 5 uwierzytelnionych użytkowników Spotify może korzystać z aplikacji w trybie deweloperskim”; „właściciel aplikacji musi mieć konto Spotify Premium, żeby aplikacje w trybie deweloperskim działały”. Każdą osobę dodaje się ręcznie w panelu (Settings → Users Management → Add new user, imię i adres e-mail konta Spotify). Konto spoza listy dostaje **kod 403**, co potwierdza wykonalność F08-KA3. Szerszy dostęp (Extended Quota Mode) od 15.05.2025 jest tylko dla organizacji i wymaga m.in. **250 tys. aktywnych użytkowników miesięcznie** — dla projektu dla znajomych nieosiągalny, co zamyka wariant (c) z Q13 ostatecznie.
**Źródło:** https://developer.spotify.com/documentation/web-api/concepts/quota-modes
**Ustalenie — R9 jest poważniejsze, niż zakłada DEC-12.** Wytyczne dla deweloperów mówią wprost: „Nazwa aplikacji nie powinna zawierać słowa »Spotify« ani być podobna do »Spotify« w brzmieniu lub pisowni” i „Nie używaj znaków towarowych Spotify, w całości ani w części, w nazwie swojej firmy, produktu, aplikacji, usługi ani witryny”. Nazwa „Spotify tools” łamie oba zdania. To nie jest już ogólne ryzyko, tylko konkretna niezgodność z regułą — dlatego wracam z tym do właściciela (pytanie P2), mimo że DEC-12 przyjmuje ryzyko.
**Ustalenie — atrybucja.** „Treści ze Spotify musisz zawsze oznaczać logo Spotify”, a dotyczy to każdych metadanych: nazw wykonawców, albumów, tytułów i okładek. W integracjach należy używać pełnego logo (znak plus napis), zielonego tylko na czarnym lub białym tle, w wersji jednobarwnej na pozostałych, nie mniejszego niż 70 px. Link do Spotify ma mieć jedną z etykiet: „OPEN SPOTIFY”, „PLAY ON SPOTIFY” albo „LISTEN ON SPOTIFY”. Logo własnej aplikacji nie może przypominać logo Spotify ani jego elementów, w tym zieleni — co potwierdza słuszność DEC-18 punkt 4.
**Źródło:** https://developer.spotify.com/documentation/design
**Skutek.** E2, E3, E4 i E1 pokazują metadane Spotify, więc atrybucja dotyczy praktycznie każdego ekranu, a żadna karta jej nie ma w kryteriach akceptacji (P6). To pytanie P4 — nieblokujące, ale do rozstrzygnięcia przed F08, bo dotyczy wyglądu wszystkich ekranów.

### 2.13 Uprawnienia, o które prosi aplikacja (sekcja 7)
Pełna lista po Fazie A, bez ani jednego nadmiarowego:

| Uprawnienie | Po co | Karta |
|---|---|---|
| `playlist-read-private` | odczyt playlist prywatnych | F02 |
| `playlist-read-collaborative` | playlisty współtworzone w `GET /me/playlists` | F02 |
| `playlist-modify-private` | zapis na playliście prywatnej | F06 |
| `playlist-modify-public` | zapis na playliście publicznej | F06 |
| `user-library-read` | odczyt Polubionych i `GET /me/library/contains` | F09 |
| `user-library-modify` | `PUT`/`DELETE /me/library` | F09 |
| `user-read-private` | kraj konta (`country`, potrzebny do `market`) i rodzaj konta (`product`, Premium) | F02, F07 |
| `streaming` | odtwarzanie w przeglądarce przez Web Playback SDK | F07 |
| `user-modify-playback-state` | `PUT /me/player/play?device_id=…` — „odtwórz ten utwór na urządzeniu SDK” (dopisane 28.11.2026, D36f) | F07 |
| `user-read-email` | wymagane przez Web Playback SDK; aplikacja e-maila nie odczytuje (dopisane 28.11.2026, D39f) | F07 |

**Nie prosimy o:** `user-read-email`, `user-read-recently-played`, `user-top-read`, `user-follow-*`, `ugc-image-upload`, `user-read-playback-state` — SDK ich w tym zastosowaniu nie potrzebuje, bo nie sterujemy cudzymi urządzeniami. **Poprawka z 28.11.2026:** z tej listy wypadły `user-read-email` (wymaga go SDK, D39f) i `user-modify-playback-state` — jest potrzebne do startu odtwarzania na urządzeniu SDK (2.7, D36f).
**Decyzja planu (D17, poprawiona 28.11.2026).** F01 prosi o uprawnienia z wierszy F02 i F06 oraz `user-read-private`; `user-library-*` dochodzi w F09, a `streaming`, `user-modify-playback-state` i `user-read-email` w F07 (D36f, D39f). Spotify nadaje uprawnienia tylko przy logowaniu, więc po dodaniu nowego uprawnienia trzeba się wylogować i zalogować ponownie — to trafi do README i do kroków ręcznych tych kart. Od F07 aplikacja zapamiętuje, które uprawnienia Spotify faktycznie przyznało (pole `scope` odpowiedzi tokenu), i na E4 prosi o ponowne logowanie, gdy brakuje uprawnień odsłuchu.

### 2.14 Decyzje z sesji F01 (25.11.2026)
**Zatwierdzone przez właściciela 25.11.2026** — D18, D19 i D20p. Numer dla D20p zostaje tymczasowy; przy najbliższej aktualizacji specyfikacji warto nadać mu docelowy numer DEC.
**Decyzja planu (D18) — dane konta tylko w pamięci modułu.** Token dostępu i token odnawiania siedzą w `sessionStorage` tej karty (D2), ale nazwa wyświetlana, kraj i rodzaj konta **nie są tam zapisywane** — zostają w pamięci modułu `src/spotify/logowanie.js` i po odświeżeniu strony są czytane ponownie z `GET /me`. Powód: token przeżywa odświeżenie, więc jedno dodatkowe zapytanie nic nie kosztuje, a po wylogowaniu nie ma czego czyścić poza tokenami — test N6 sprawdza, że w pamięci karty nie ma ani nazwy, ani identyfikatora, ani kraju konta (A10, specyfikacja sekcja 6, minimalizacja).
**Decyzja planu (D19) — logowanie w trybie atrapy nie wychodzi z przeglądarki.** Przejście na `accounts.spotify.com/authorize` to nawigacja, nie zapytanie `fetch`, więc atrapa (D15) nie jest w stanie go przechwycić. W trybie atrapy aplikacja po kliknięciu „Zaloguj przez Spotify” sama wraca na własny adres z fikcyjnym kodem i dalej idzie dokładnie tą samą ścieżką co na produkcji (odbiór kodu → `POST /api/token` w atrapie → token). E0 w trybie atrapy ma też wybór konta fikcyjnego (Użytkownik A / Użytkownik B) — bez niego nie da się wykonać kroku 3 z „Jak sprawdzić ręcznie” w karcie F01 ani ręcznie sprawdzić N6.
**Decyzja planu (D20p) — zapytanie o token zostaje w `zapytania.js`.** Wymiana kodu na token i odnawianie idą na `accounts.spotify.com`, nie na Web API, ale wołają `fetch`, więc trafiły do `src/spotify/zapytania.js` jako `zapytajOToken()`. Reguła z sekcji 3 („jedyne miejsce, które wywołuje `fetch`”) zostaje dzięki temu nienaruszona, a bramka N3 w atrapie widzi także te zapytania. Oznaczenie „D20p” (p — propozycja), bo numer DEC-20 jest już zajęty przez decyzję właściciela z sekcji 10; przy akceptacji planu warto nadać mu docelowy numer.

### 2.15 Decyzje z sesji F02 (25.11.2026)
**Do zatwierdzenia przez właściciela** — D21p, D22p i D23p. Litera „p” znaczy propozycja: numery DEC nadaje właściciel przy aktualizacji specyfikacji.
**Decyzja planu (D21p) — ścieżka nawigacji powstaje w F02, nie w F03.** Tabela plików w sekcji 3 przypisuje `src/widoki/sciezka.js` karcie F03, ale karta F02 punkt 2 wymaga ścieżki „Playlisty” na E1. Pierwszeństwo ma karta (`AGENTS.md`), więc plik powstał w tej sesji w wersji minimalnej: jeden poziom bieżący, nieklikalny, przyklejony przy przewijaniu. Karta F03 dołoży poziomy wcześniejsze jako linki (W2). Sekcji 3 nie zmieniam sam — to zapis rozbieżności, nie poprawka planu.
**Decyzja planu (D22p) — brak pola `is_playable` znaczy „dostępny”.** Reguła z D4 mówi, kiedy utwór jest niedostępny (`is_playable` równe `false`), ale nie mówi, co zrobić, gdy pola w ogóle nie ma — a nie ma go zawsze, gdy zapytanie zapomni parametru `market` (D3). `src/spotify/dostepnosc.js` traktuje wtedy utwór jako dostępny. Powód: błąd po tej stronie daje przeoczony utwór, a po drugiej — całą bibliotekę na szaro i licznik liczący wszystko. Parametru `market` pilnuje test, który sprawdza każde zapytanie o pozycje.
**Decyzja planu (D23p) — co się dzieje po trzech nieudanych próbach.** Trzy próby z F02-KA4 to pierwsze zapytanie i dwa ponowienia z `zapytania.js` (`ponowienia = 2`), z czekaniem tyle, ile każe `Retry-After`. Gdy i trzecia się nie uda, przerywamy całe wczytywanie i pokazujemy komunikat z „Spróbuj ponownie”, a playlisty wczytane do tej pory zostają na ekranie. Tak samo przy wyczerpanym przydziale (bez ponawiania, 2.6) i przy braku połączenia. Playlisty wczytujemy po dwie równolegle (`ROWNOLEGLE` w `src/spotify/playlisty.js`), zgodnie z szacunkiem z 2.6; drugie wywołanie `wczytajWszystko()` nie uruchamia drugiego wczytywania, tylko oddaje to, które już trwa (karta F02: „drugie kliknięcie”).

### 2.16 Decyzja właściciela z 25.11.2026 — E1 pokazuje tylko playlisty do edycji
**Decyzja właściciela (do nadania numeru DEC).** Na E1 widać wyłącznie playlisty, które użytkownik może poprawić: własne — prywatne i publiczne — oraz cudze współtworzone. Cudze playlisty obserwowane nie pokazują się wcale. Powód: skoro nie da się ich poprawić, kafelek bez liczby utworów tylko zajmuje miejsce i myli. Licznik i tak ich nie liczył, więc jego wartość się nie zmienia (12 na danych startowych).
**Uwaga do brzmienia.** „Prywatna” to nie to samo co „do edycji”: własna playlista publiczna też jest do edycji, a cudza obserwowana nie jest, nawet gdy jest publiczna. Kryterium zostaje bez zmian — reguła D10: właściciel to ja albo playlista jest współtworzona.
**Polubione utwory zostają w F09** (decyzja właściciela z tej samej rozmowy). W F02 licznik liczy tylko playlisty, a F02-KA1 nadal oczekuje 12; po F09 wejdą Polubione i będzie 14.
**Co z tego wynika dla kodu (zrobione w sesji F02).** `wczytajPlaylisty()` w `src/spotify/playlisty.js` domyślnie oddaje tylko playlisty do edycji; pełną listę zwraca na wyraźne życzenie (`tylkoDoEdycji: false`) i korzysta z tego funkcja zgodności `wczytajPlaylistyDoSzkieletu()` w `src/main.js`, bo sprawdzają ją testy F00 i N3. Wskaźnik postępu liczy od teraz playlisty do edycji („Sprawdzono 3 z 5 playlist” na danych startowych). O utwory cudzych playlist nie pytamy wcale.
**Pięć miejsc do zmiany w dokumentach. Właściciel zatwierdził 25.11.2026; punkty 1–4 są już wpisane, punkt 5 zostaje otwarty do karty F03.**
1. **WPISANE — `docs/specyfikacja.md` sekcja 11, A2:** „Licznik, E3 i przycisk »Zamień« obejmują tylko playlisty, które użytkownik może edytować (własne — prywatne i publiczne — oraz współtworzone). Playlisty obserwowane, których użytkownik nie może edytować, nie pokazują się na E1: w trybie deweloperskim Spotify nie oddaje ich utworów, więc nie da się ich sprawdzić. To zastępuje wersję A2 z kafelkiem i dopiskiem »Playlista innej osoby — nie można jej sprawdzić«.”
2. **WPISANE — `docs/funkcje/F02-playlisty-licznik.md`, Zachowanie punkt 1:** „wczytuje wszystkie playlisty użytkownika, które może edytować (własne i współtworzone), i ich utwory, ze wskaźnikiem postępu »Sprawdzono 12 z 40 playlist« (A6)”.
3. **WPISANE — `docs/funkcje/F02-playlisty-licznik.md`, Zachowanie punkt 3 usunięty** (zdanie o cudzych playlistach obserwowanych na E1); dawne punkty 4 i 5 przenumerowane na 3 i 4.
4. **WPISANE — `docs/funkcje/F00-fundament.md`, F00-KA1:** liczba kafelków na danych startowych dla Użytkownika A to **5**, nie 6 (po F09: 6, nie 7). Razem z tym poprawiony `testy/f00-szkielet.test.js`: pierwszy test sprawdza teraz oba stany — że atrapa oddaje 6 playlist i że na E1 trafia 5 — a dopisek z A2 sprawdza osobny test widoku, bo widok musi poradzić sobie z playlistą bez liczby utworów.
5. **OTWARTE — `docs/funkcje/F03-playlista-i-niedostepne.md`, F03-KA2:** kryterium „cudzej playlisty nie można otworzyć” spełnia się teraz samo, bo nie ma jej na E1. Karty F03 nie zmieniam, bo nie ma jeszcze brzmienia do wpisania: to pytanie do rozstrzygnięcia na starcie F03 — zostawiamy kryterium jako zabezpieczenie (wejście adresem `#playlista/<cudza>` ma pokazać komunikat), czy je wykreślamy.
**Dla `design.md`** nie wynika z tego nic: sekcja 13 nie opisuje kafelka cudzej playlisty.

---

### 2.17 Prawdziwe nazwy pól w odpowiedziach Spotify (sprawdzone 25.11.2026 na koncie właściciela)

Pierwsze uruchomienie F02 na prawdziwym koncie pokazało, że dokumentacja, z której pisałem Fazę A, nie zgadza się z odpowiedziami Spotify w trybie deweloperskim w trzech nazwach pól. Licznik pokazywał 0 mimo niedostępnych utworów, kafelki nie miały liczby utworów, a dopisek z A2 wychodził pod każdą playlistą. Testy tego nie wychwyciły, bo atrapa miała dokładnie te same złe nazwy co kod.

| Czego używał kod | Co Spotify naprawdę oddaje |
|---|---|
| pozycja playlisty → `track` | pozycja playlisty → **`item`** |
| playlista → `tracks.total` | playlista → **`items.total`** |
| `GET /playlists/{id}/tracks` | **`GET /playlists/{id}/items`** (to było dobrze) |

**Co się potwierdziło — R1 trzyma się.** W obiekcie utworu jest `is_playable`, a z parametrem `market` (kraj konta `PL` czytany z `GET /me`) przychodzi poprawnie. `GET /playlists/{id}/tracks` zwraca 403, czyli stary punkt naprawdę jest wyłączony. Odczyt cudzej playlisty obserwowanej zwraca 403 — zgodnie z A2. Pola `linked_from` nie widać, więc podmiana wersji utworu (track relinking) nie ukrywa niedostępnych.

**Decyzja właściciela z 25.11.2026.** Poprawiamy jedno i drugie: kod czyta oba warianty nazw (`item` i `track`, `items.total` i `tracks.total`), a atrapa od teraz odpowiada jak prawdziwe Spotify — przemianowanie dzieje się na granicy odpowiedzi w `src/atrapa/fetch.js`, bo wewnętrzny magazyn atrapy (`_pozycje[].track`) to jej własna sprawa, nie kształt API. Parametr `fields` prosi o utwór pod oboma nazwami; nazwa, której punkt nie zna, jest pomijana bez błędu (sprawdzone). Zmienione oczekiwania w `testy/f00-atrapa.test.js`: trzy dotyczące kształtu odpowiedzi `/items` i jedno o braku liczby utworów cudzej playlisty.

**Czego nadal nie wiemy.** Kształt odpowiedzi `GET /me/tracks` (Polubione) i punktów `PUT`/`DELETE /me/library` nie jest sprawdzony na prawdziwym koncie — brakuje uprawnienia `user-library-read`, które dochodzi w F09. Atrapa trzyma tam nadal pole `track`. **Karta F09 musi to sprawdzić jako pierwszy krok.** To samo dotyczy odpowiedzi `POST`/`DELETE /playlists/{id}/items` w F06: zwracany `snapshot_id` jest sprawdzony tylko w dokumentacji.

**Wniosek na kolejne karty.** Kształt odpowiedzi, na którym opiera się karta, sprawdzamy na prawdziwym koncie **przed** pisaniem atrapy dla niego, a nie po. Atrapa zgodna z dokumentacją, a nie z odpowiedzią serwera, daje zielone testy i zepsutą aplikację — dokładnie to zdarzyło się tutaj.

---

## 3. Architektura i pliki

Strona statyczna, bez własnej bazy i bez serwera (DEC-11, D14). Zwykły JavaScript i moduły ES, bez frameworka: zakres MVP to pięć ekranów, a framework w budżecie 6 godzin kosztuje więcej, niż daje.

| Plik / folder | Co w nim jest | Karta |
|---|---|---|
| `index.html` | jedna strona, punkt wejścia | F00 |
| `src/main.js` | start aplikacji, prosty router na adresach z `#` jak w prototypie | F00 |
| `src/spotify/zapytania.js` | jedyne miejsce, które wywołuje `fetch`: nagłówek z tokenem, obsługa 429 z `Retry-After` i `QUOTA_EXCEEDED`, obsługa 401 (odnowienie tokenu), brak połączenia; od F01 także `zapytajOToken` (wymiana kodu i odnawianie na `accounts.spotify.com`) | F00, F01, F02 |
| `src/spotify/logowanie.js` | PKCE, `sessionStorage`, wylogowanie, odnawianie | F01 |
| `src/spotify/playlisty.js` | `GET /me/playlists`, `GET /playlists/{id}/items`, `fields`, stronicowanie, `market` | F02 |
| `src/spotify/dostepnosc.js` | reguła „niedostępny” (D4), licznik, pomijanie plików lokalnych i podcastów (A8) | F02 |
| `src/spotify/szukanie.js` | reguła dopasowania z A3, tryb awaryjny, do 5 wersji (D5, D6) — powstał w F05 | F05 |
| `src/spotify/zamiana.js` | kolejność dodaj→usuń, `snapshot_id`, blokada N5 (D7, D9, D10) | F06 |
| `src/spotify/biblioteka.js` | Polubione: odczyt i zapis przez `/me/library` (D16) | F09 |
| `src/spotify/odtwarzacz.js` | Web Playback SDK, stan odsłuchu (gra, pauza, pozycja, koniec utworu), przewijanie, brak Premium i uprawnień; silnik na atrapie (D36f) | F07 |
| `src/widoki/e0…e4.js` | ekrany; teksty komunikatów dokładnie z kart | F01–F09 |
| `src/widoki/sesja.js` | elementy wspólne dla wszystkich ekranów: dopisek A16, pasek konta z „Wyloguj”, dialog „Sesja wygasła”, teksty komunikatów logowania (doszedł w F01) | F01 |
| `src/widoki/sciezka.js` | ścieżka nawigacji, przyklejona, klikalne poziomy (W2) | F02 (jeden poziom), F03 (klikalne poziomy) — D21p |
| `src/style/zmienne.css`, `src/style/app.css` | zmienne z `design.md` sekcja 10 z własnym akcentem (DEC-18), komponenty z sekcji 6 i 13 | F00 |
| `src/atrapa/fetch.js`, `src/atrapa/dane-startowe.js`, `src/atrapa/odtwarzacz.js` | atrapa Spotify i odtwarzacza, dane z DEC-19 (D15) | F00 |
| `testy/*.test.js` | testy jednym poleceniem, osobny plik na niezmienniki N1–N6 i N2a | F00+ |
| `.env.example`, `.gitignore`, `.claude/settings.json` | `VITE_SPOTIFY_CLIENT_ID`, `VITE_SPOTIFY_REDIRECT_URI`, `VITE_TRYB_ATRAPY` bez wartości; blokada odczytu `.env` | F00 |

Narzędzia: Vite (praca lokalna i build), Vitest (testy, `npm test`). Oba bez konfiguracji serwerowej.

---

## 4. Statusy funkcji i co robi każda karta

| ID | Funkcja | Priorytet | Status | Co doszło po Fazie A |
|---|---|---|---|---|
| F00 | Fundament i zabezpieczenia | MVP-1 | **zbudowana 25.11.2026** | atrapa na poziomie `fetch` (D15); adres powrotu `127.0.0.1` w README (D13); nazwy zmiennych w `.env.example` (sekcja 3); akcent zielony z logo Spotify `#1ed760` (DEC-21; wcześniej miętowy `#3fe0b0`) |
| F01 | Logowanie i wylogowanie | MVP-1 | **zbudowana 25.11.2026** | PKCE (D1), `sessionStorage` (D2), wariant „odnawianie bez utraty ekranu” dla F01-KA5, lista uprawnień (D17); dane konta tylko w pamięci modułu, nie w `sessionStorage` (D18); logowanie w trybie atrapy bez wyjścia z przeglądarki (D19) |
| F02 | Playlisty i licznik | MVP-1 | **zbudowana i sprawdzona na prawdziwym koncie 25.11.2026** | wykrywanie przez `is_playable` z `market` (D3, D4); zakaz zapytań o pojedyncze utwory (D11); `fields` i `limit=50`; obsługa 429 z `Retry-After`; ścieżka nawigacji weszła tu, nie w F03 (D21p); brak pola `is_playable` = utwór dostępny (D22p); E1 pokazuje tylko playlisty do edycji, cudze obserwowane znikają — decyzja właściciela z 25.11.2026 (2.16); prawdziwe nazwy pól `item` i `items.total` (2.17); okładka playlisty na kafelku z pola `images`, rozmiar docelowy 300 px (DEC-22, D31f); liczba niedostępnych utworów na kafelku, z tej samej funkcji co licznik (DEC-23, D32f) |
| F03 | Playlista i lista niedostępnych | MVP-1 | **zbudowana 25.11.2026** | kafelki E1 klikalne; E2 i E3 z pełnej listy wierszy bez stronicowania (D23f); scalanie powtórzeń w obrębie playlisty (DEC-20); F03-KA2 przeredagowane na zabezpieczenie wejścia adresem (D24f); atrybucja Spotify w stopce E2 i E3 (D25f) |
| F05 | Wyszukiwanie zamienników | MVP-1 | **zbudowana 26.11.2026** | `limit=10`, do 3 stron, drugie zapytanie jako tryb awaryjny (D5, D6); wybór jako lista pól `radio` (D27f); link atrybucji obok etykiety, nie w niej (D28f); wyszukiwanie w atrapie widzi utwory dopisane przez `dopiszUtwor` (D29f) |
| F06 | Zapis zamiany | MVP-1 | **zbudowana 26.11.2026** (czeka na punkt kontrolny „pełna ścieżka” i Fazę C) | kolejność dodaj→usuń (D7); `snapshot_id` dla A5 (D9); powtórzony utwór — osobny `POST` na każdą pozycję, od ostatniej, potem jedno `DELETE` (D8 w brzmieniu z D30f); 429 przy zapisie to błąd zapisu, bez ponawiania (A4) |
| F07 | Odsłuch w aplikacji | MVP-2 | **zbudowana 28.11.2026, druga wersja wg prototypu v5** (czeka na F07-KA7 na prawdziwym koncie) | Web Playback SDK z paskiem jak w prototypie v5 (D36f); uprawnienia `streaming` i `user-modify-playback-state` → jednorazowe ponowne logowanie; wybór wiersza zieloną ramką (D38f); bez linku „PLAY ON SPOTIFY” (D37f); P3 wraca w F07-KA7 |
| F08 | Publikacja i dostęp | MVP-2 | **gotowa do budowy** | dwa adresy powrotu (D13); 403 dla konta spoza listy potwierdza F08-KA3; atrybucja ma gospodarza w F03 i F05 (P4 zamknięte) |
| F09 | Polubione utwory | MVP-2 | **gotowa do budowy** | `/me/library` z `uris` (D16); A17 rozstrzygnięte na NIE — informacja zostaje na stałe |

---

## 5. Kolejność pracy i punkty kontrolne

Kolejność z sekcji 3 specyfikacji zostaje: F00 → F01 → **F02 (punkt kontrolny: licznik na prawdziwym koncie)** → F03 → **F05 (punkt kontrolny: widać wersje, nic się nie zmienia)** → **F06 (punkt kontrolny: pełna ścieżka)** → Faza C dla F06 → F09 → Faza C dla F09 → F07 → F08 → Faza C całego MVP.

Jedna zmiana w kolejności względem sekcji 3: **F09 przed F07 i F08**, a weryfikację Fazy C dla F09 robimy zaraz po niej. Powód: F09 zmienia prawdziwe dane (Polubione), a F07 i F08 nie zmieniają niczego, więc karty dotykające danych kończymy razem, póki kontekst jest świeży. Plan czasu w sekcji 3 i tak stawia Fazę C dla F09 przed F07.

Po Fazie A realny szacunek rośnie z 5 h 50 min do **ok. 6 h 30 min**: F06 +10 min (wariant (a) jest prostszy od obejścia: dodanie na kilka pozycji i jedno usunięcie), F02 +10 min (`fields`, stronicowanie, obsługa 429), atrybucja +15 min rozłożone na F03 i F08, minus 5 min na F07, bo R8 jest już sprawdzone. Przekroczenie DEC-17 o ok. 30 min — to realizacja ryzyka R6, nie nowy problem; wariant awaryjny z R6 zostaje bez zmian: jeśli czas się skończy przed F06, F06 przechodzi do następnej sesji i nie zapisujemy na skróty.

---

## 6. Testy i atrapa

- `npm test` uruchamia wszystko; atrapa podstawia `fetch` i odrzuca każdy nieznany adres (F00-KA4, N3).
- Osobny plik na każdy niezmiennik: `testy/niezmienniki-N1.test.js` … `N6`, plus `N2a`. Tych plików nie zmieniamy przy kolejnych kartach.
- **Ustalenie z sesji F00 (25.11.2026, decyzja właściciela).** Powyższe dwa zdania są w napięciu: N1, N2, N2a, N4 i N5 sprawdzają zapis zamiany, czyli kod z F06 i F09, więc w F00 nie ma czego sprawdzać.
  Właściciel wybrał wariant „tylko wykonalne teraz”: F00 zakłada **wyłącznie** `testy/niezmienniki-N3.test.js`, bo N3 da się sprawdzić na samej atrapie.
  Pozostałe pliki zakłada karta, która buduje sprawdzane zachowanie: **N6 → F01** (założony 25.11.2026: `testy/niezmienniki-N6.test.js`), **N1 i N5 → F06**, **N2, N2a i N4 → F06 i F09**.
  Każdy taki plik od chwili założenia zostaje bez zmian. Odrzucone: zakładanie wszystkich siedmiu plików w F00 z pustymi testami `it.todo` — kolejne karty musiałyby je wypełniać, czyli zmieniać.
- **Założone w karcie F06 (26.11.2026):** `testy/niezmienniki-N1.test.js`, `niezmienniki-N2.test.js`, `niezmienniki-N4.test.js`, `niezmienniki-N5.test.js`. N2 i N4 obejmują playlisty, bo tylko one mają numery pozycji; wyjątek dla Polubionych (A17) i niezmiennik N2a dostaną własne pliki w karcie F09 — dzięki temu pliki założone w F06 zostają bez zmian, jak wymaga zasada wyżej.
- **Liczby w testach biorą się z danych startowych, nie z wpisanej wartości.** Licznik oczekiwany w F02-KA1 liczymy z pliku `dane-startowe.js` (suma niedostępnych pozycji na playlistach do edycji, bez plików lokalnych). Dzięki temu po F09, gdy do licznika wchodzą Polubione, test przechodzi z 12 na 14 bez ręcznego podmieniania oczekiwanej wartości — czyli bez pozornego złamania reguły z `AGENTS.md` (P9).
- Test N3 dopuszcza listę domen Spotify (`api.spotify.com`, `accounts.spotify.com`, `sdk.scdn.co`, `open.spotify.com` i serwery treści), a nie jeden adres (2.7). Plik `niezmienniki-N3.test.js` nie wymagał w karcie F07 żadnej zmiany: `open.spotify.com` był na liście od F00, a test `f07-odsluch.test.js` dokłada własne sprawdzenie, że adres skryptu odtwarzacza stoi na tej liście.
- Przypadki, które atrapa musi umieć poza DEC-19: 429 z `Retry-After`, 429 z `QUOTA_EXCEEDED`, 403 (konto spoza listy dostępu), 401 (token wygasł), błąd zapisu, zmieniony `snapshot_id`, brak połączenia, błąd odtwarzacza, utwór bez żadnej wersji, wersje niedostępne wśród wyników szukania.

---

## 7. Później
Lista z sekcji 3 specyfikacji zostaje bez zmian. Faza A dodaje:
- rozdzielenie powodów niedostępności (`restrictions.reason`: `market`, `product`, `explicit`) na osobne komunikaty — w MVP wszystkie traktujemy tak samo (D4);
- „Zamień wszędzie” dotyczy teraz tylko tego samego utworu na **różnych** playlistach — wystąpienia na jednej playliście załatwia DEC-20;
- zapas na wypadek, gdyby Spotify przywróciło usuwanie po numerze pozycji — wtedy obejście z P1 można usunąć;
- wejście „wstecz” na E4 po udanej zamianie: adres `#zamiennik/<id>/<numer>` wskazuje wtedy utwór, który jest już dostępny, a ekran szuka dla niego wersji — wejście bez sensu, kosztujące zapytania (znalezione w F06, poza zakresem karty);
- **sekcja „Wyszukaj inny utwór samodzielnie” na E4** z prototypu v5 — pola „Wykonawca” i „Tytuł”, do 5 najnowszych dostępnych utworów. Nie było jej w poleceniach do F07 (28.11.2026); do zaplanowania jako osobna karta;
- własna domena i wersja na telefon — bez zmian.

## 8. Wnioski
Trail-code jest w repozytorium (`.trail/`), więc wnioski z tej sesji zapiszemy jako learnings, nie tutaj. Proponowana treść (do zapisu po zgodzie właściciela, `trail note --touches docs/plan.md --anyway`) jest w odpowiedzi agenta na końcu sesji; dotyczy dwóch rzeczy: wykrywania niedostępności przez `is_playable` z `market` (plik `src/spotify/dostepnosc.js`) i braku usuwania po numerze pozycji (`src/spotify/zamiana.js`).

## 9. Następny krok
**Stan po sesji F02 (25.11.2026).** E1 działa na pełnej skali: po zalogowaniu aplikacja wczytuje wszystkie playlisty (`GET /me/playlists`, stronicowanie po 50) i utwory playlist do edycji (`GET /playlists/{id}/items` z `market`, `limit=50` i `fields`), pokazuje postęp „Sprawdzono X z Y playlist” z paskiem i skeletonami, a potem siatkę kafelków i przycisk „Utwory niedostępne” z licznikiem. Na E1 są tylko playlisty do edycji (decyzja właściciela, 2.16), więc na danych startowych widać 5 kafelków, a licznik pokazuje 12. „Odśwież” wczytuje wszystko ponownie i jest nieaktywny w trakcie wczytywania. Zero zapytań o pojedyncze utwory (D11).

Co powstało: `src/spotify/playlisty.js` (odczyt, stronicowanie, `market`, `fields`, postęp, obsługa 429), `src/spotify/dostepnosc.js` (reguła niedostępności, pomijanie plików lokalnych i podcastów, licznik), `src/widoki/sciezka.js` (ścieżka nawigacji, jeden poziom — D21p), `testy/f02-playlisty-licznik.test.js` (F02-KA1…KA4 i przypadki brzegowe). Zmienione: `src/widoki/e1.js` (pasek akcji z licznikiem, postęp, skeleton, stan pusty), `src/main.js` (przepływ E1, czyszczenie ekranu przy wylogowaniu), `src/style/app.css` (ścieżka, licznik, pasek postępu, stan pusty).

**Czego F02 nie ruszał:** atrapy z F00 i danych startowych, `zapytania.js` (obsługa 429 z `Retry-After` była już gotowa), `logowanie.js`, istniejących testów F00, F01, N3 i N6 — żaden oczekiwany wynik nie został zmieniony. Funkcja `wczytajPlaylistyDoSzkieletu()` w `src/main.js` została jako cienka nakładka na nowy moduł, bo sprawdzają ją testy F00 i N3.

**Sprawdzenie na prawdziwym koncie (25.11.2026).** Wyszły trzy błędy: licznik 0, brak liczby utworów na kafelkach i dopisek z A2 pod własnymi playlistami. Przyczyna wspólna: trzy nazwy pól w odpowiedziach Spotify (2.17). Poprawione w kodzie i w atrapie. Czwarta uwaga właściciela — kafelki nie są klikalne — to zakres karty F03 (ekran E2), a piąta — brak kafelka „Polubione utwory” — zakres F09 (2.16).

**Karta F02 zamknięta 25.11.2026.** Właściciel potwierdził: `npm test` przechodzi, poprawka jest w commicie, a na prawdziwym koncie licznik i kafelki działają — czyli F02-KA5 i punkt kontrolny z sekcji 5 („licznik na prawdziwym koncie”) są zaliczone. Oba learningi zapisane w `.trail/learnings`.

**Punkty otwarte na starcie F03 — rozstrzygnięte 25.11.2026:**
1. F03-KA2 zostaje jako zabezpieczenie wejścia adresem `#playlista/<id>` (decyzja właściciela; nowe brzmienie wpisane do karty — D24f).
2. D21p, D22p i D23p z 2.15 — **nadal czekają na numery DEC od właściciela**. Nie blokowały budowy F03.
3. Kafelki na E1 są klikalne — zrobione.

**Stan po sesji F03 (25.11.2026).** Kafelek na E1 jest linkiem na `#playlista/<id>`. E2 pokazuje pozycje playlisty w kolejności ze Spotify (numer, tytuł, wykonawca, album, rok); utwory niedostępne mają etykietę „Niedostępny” i przycisk „Zamień”, pliki lokalne i odcinki podcastów zostają zwykłymi wierszami bez „Zamień” (A8). E3 pokazuje niedostępne pozycje ze wszystkich playlist do edycji, w kolejności playlist z E1 i numerów pozycji, z powtórzeniami scalonymi w obrębie jednej playlisty (DEC-20). „Zamień” na E2 i cały wiersz E3 (przycisk, więc Tab i Enter działają same) prowadzą na E4, który na razie pokazuje tylko ścieżkę nawigacji i komunikat — wersje dochodzą w F05. Na danych startowych: 12 pozycji, 11 wierszy na E3.

Co powstało: `src/widoki/e2.js`, `src/widoki/e3.js`, `src/widoki/e4.js` (zalążek pod F05), `public/spotify-logo-zielone.svg`, `testy/f03-playlista-i-niedostepne.test.js` (F03-KA1…KA8 i przypadki brzegowe). Zmienione: `src/widoki/e1.js` (kafelek jako link, stopka z atrybucją — D26f), `src/widoki/sesja.js` (stopka z atrybucją), `src/main.js` (trasy `#playlista/<id>`, `#niedostepne`, `#zamiennik/<id>/<numer>/<skad>`, akcja „zamien”, wczytanie danych przy wejściu prosto z adresu), `src/style/app.css` (wiersze E2 i E3, stopka z logo, kafelek jako link).

**Decyzja planu (D23f) — duże listy bez stronicowania.** Karta F03 zostawiała planowi sposób wyświetlania playlist z kilkuset utworami, a plan tego nie rozstrzygał. Właściciel wybrał 25.11.2026 rysowanie wszystkich wierszy od razu. Powód: przeglądarka radzi sobie z kilkuset wierszami, ścieżka nawigacji i nagłówek tabeli są przyklejone, a stronicowanie i wirtualizacja dokładają sterowanie i psują dostępność z klawiatury. Odrzucone: strony po 50 pozycji; wirtualizacja. Do rewizji, gdyby na prawdziwym koncie wyszła playlista, przy której widać zacinanie.

**Decyzja planu (D24f) — F03-KA2 zostaje jako zabezpieczenie.** Cudzych playlist nie ma na E1 (2.16), więc kryterium w starym brzmieniu spełniało się samo. Właściciel wybrał 25.11.2026 zachowanie go: wejście adresem `#playlista/<id>` na playlistę bez prawa edycji pokazuje komunikat z A2 i nie rysuje listy utworów. Powód: adres można wkleić albo mieć w zakładkach, a kilka linii kodu jest tańsze niż pusty ekran bez wyjaśnienia. Odrzucone: wykreślenie kryterium z karty.

**Decyzja planu (D25f) — stopka z atrybucją ma własne czarne tło.** Wytyczne Spotify pozwalają na zielone logo wyłącznie na czarnym albo białym tle, a tło aplikacji to `#121212`. Właściciel wybrał 25.11.2026 czarną stopkę (`--color-bg-outer`) z zielonym logo zamiast wersji jednobarwnej białej na tle aplikacji. Plik `public/spotify-logo-zielone.svg` powstał z oficjalnego `logo/full-logo-framed.svg`: zdjęta ramka pola ochronnego, kadr przycięty do znaku, kolor zmieniony z czerni na `#1ED760`; kształtów nie ruszano. Szerokość zadeklarowana w znaczniku to 140 px przy wymaganych 70 px.

**Decyzja planu (D26f) — atrybucja obejmuje także E1.** Karta wymagała logo „w stopce każdego ekranu z metadanymi ze Spotify”, a kryterium F03-KA8 wymieniało tylko E2 i E3, mimo że E1 pokazuje nazwy playlist i liczby utworów, czyli też dane ze Spotify. Właściciel rozstrzygnął 25.11.2026: E1 dopisany do F03-KA8 i do wspólnego elementu stopki. E0 zostaje bez logo — ekran logowania nie pokazuje żadnych danych ze Spotify.

**Stan po sesji F05 (26.11.2026).** E4 działa: po wejściu z E2 albo z E3 ekran pokazuje nagłówek „Zastępujesz: [tytuł] — [wykonawca] (playlista: [nazwa], pozycja [n])” i szuka dostępnych wersji. Pierwsze zapytanie to `track:"<tytuł bazowy>" artist:"<pierwszy wykonawca>"` z `market`, `limit=10`, do 3 stron; gdy nie da ani jednej wersji, idzie drugie, bez `artist:`, i nad listą staje ostrzeżenie o innych wykonawcach (D6). Lista ma najwyżej 5 wersji od najnowszego roku (wersja bez roku na końcu), każda z tytułem, wykonawcą, albumem i rokiem (A13) oraz linkiem „PLAY ON SPOTIFY” w nowej karcie; w stopce jest logo Spotify (F05-KA6). Nic nie jest zaznaczone domyślnie (A1), „Zapisz” bez wyboru jest nieaktywny z podpowiedzią, „Anuluj” (a przy braku wersji „Wróć”) wraca na ekran źródłowy. Wyszukiwanie startuje raz na pozycję — powrót na ten sam adres nie wysyła kolejnych zapytań (R4). Nic nie jest zapisywane.

Co powstało: `src/spotify/szukanie.js` (reguła A3, dwa zapytania, stronicowanie, sortowanie, filtr dostępności), `testy/f05-zamienniki.test.js` (F05-KA1…KA6 i przypadki brzegowe). Zmienione: `src/widoki/e4.js` (pełny ekran zamiast zalążka z F03), `src/main.js` (przepływ E4, wybór wersji, ponowienie po błędzie, czyszczenie stanu przy wylogowaniu), `src/style/app.css` (lista wersji, link atrybucji, przyciski ekranu), `src/atrapa/fetch.js` (wyszukiwanie widzi utwory dopisane w testach — D29f).

**Czego F05 nie ruszał:** `zapytania.js` (obsługa 429 z `Retry-After` była gotowa), `playlisty.js`, `dostepnosc.js`, `logowanie.js`, danych startowych atrapy ani żadnego istniejącego oczekiwanego wyniku w testach F00, F01, F02, F03, N3 i N6.

**Decyzja planu (D27f) — wybór wersji to lista pól `radio`, nie klikalne wiersze.** Karta wymaga wyboru kliknięciem albo klawiaturą, bez domyślnego zaznaczenia (A1, punkt 4). `fieldset` z polami `radio` daje to od przeglądarki: wybór jednokrotny, strzałki i spację, odczyt przez czytnik ekranu i stan „zaznaczone” bez naszego kodu. Odrzucone: wiersze jako przyciski z własną obsługą klawiatury (tak jest na E3) — tam wiersz prowadzi na inny ekran, a tu zmienia stan tego samego ekranu, więc przycisk byłby mylący.

**Decyzja planu (D28f) — link „PLAY ON SPOTIFY” stoi obok etykiety wiersza, nie w niej.** Kliknięcie w etykietę pola `radio` zaznacza wersję, więc link w jej środku wybierałby wersję przy okazji otwierania nowej karty. Link jest osobnym elementem wiersza, po prawej. Adres bierzemy z `external_urls.spotify`, a gdy go nie ma (atrapa oddaje sam `uri`), składamy `https://open.spotify.com/track/<id>` — `spotify:track:<id>` nie otworzy się w przeglądarce. **Nieaktualne od 28.11.2026:** link usunięty (D37f).

**Decyzja planu (D29f) — wyszukiwanie w atrapie widzi utwory dopisane w testach.** `atrapa.dopiszUtwor()` zapisywał wersje, ale `GET /v1/search` szukał wyłącznie po `NIEDOSTEPNE_DEF`, więc dopisanego utworu nie znajdował. Bez tego nie da się sprawdzić F05-KA1: dane startowe z DEC-19 mają najwyżej 5 dostępnych wersji na utwór, a kryterium mówi o siedmiu. Atrapa zapamiętuje teraz tytuł dopisanego utworu i dopasowuje go po tytule bazowym, dopiero gdy `NIEDOSTEPNE_DEF` nic nie da — żaden istniejący oczekiwany wynik się nie zmienił. Odrzucone: dopisanie siódmej wersji do danych startowych (zmieniłoby liczby, na których stoją testy F02 i F03) i wpisanie oczekiwanej piątki wprost w test (łamie regułę P9: liczby liczone z danych, nie wpisywane).

**Uwaga na przyszłość (R4).** Jedno wejście na E4 to od 1 do 6 zapytań, zgodnie z D5 i D6, i dokładnie to sprawdza test „nie wychodzi poza 3 strony”. Przy ekranie E3 z kilkunastoma wierszami użytkownik może wejść na E4 wiele razy w krótkim czasie; stan ekranu pamięta wynik dla danej pozycji, więc powroty nie kosztują zapytań, ale przejście przez wszystkie pozycje po kolei już tak. Do oceny po sprawdzeniu na prawdziwym koncie.

**Stan po sesji F06 (26.11.2026).** „Zapisz” na E4 naprawdę zapisuje. Przed wysłaniem czegokolwiek aplikacja sprawdza „możliwa edycja = tak” (N5, D10) i wersję playlisty `snapshot_id` (A5, D9); zgodna wersja przepuszcza zapis, różna zatrzymuje go, wczytuje playlistę ponownie i pokazuje komunikat z F06-KA4. Sam zapis to `POST` wybranej wersji na pozycje niedostępnego utworu i jedno `DELETE` starego adresu, zawsze w tej kolejności (D7). W trakcie zapisu przycisk pokazuje „Zapisywanie…” i jest nieaktywny; dwa szybkie kliknięcia dają jedną zamianę (F06-KA5). Po potwierdzeniu przez Spotify (A4) ekran wraca na E2 albo E3 z toastem „Zapisano. Utwór został zastąpiony.”, a licznik maleje o liczbę zamienionych pozycji — na danych startowych z 12 na 11, a przy powtórzonym utworze z Podróży z 12 na 10 (N4, DEC-20). Nieudany zapis pokazuje komunikat nad przyciskami, zostawia zaznaczenie i nie ponawia niczego sam.

Co powstało: `src/spotify/zamiana.js` (blokada N5, sprawdzenie wersji playlisty, kolejność dodaj→usuń, naniesienie wyniku na wczytane dane), `testy/f06-zapis-zamiany.test.js` (F06-KA1…KA5, KA7…KA11 i przypadki brzegowe) oraz pliki niezmienników `testy/niezmienniki-N1.test.js`, `N2`, `N4`, `N5` (sekcja 6). Zmienione: `src/widoki/e4.js` (stany zapisu, komunikaty błędów, brak „Zapisz” na cudzej playliście), `src/widoki/sesja.js` (toast z komunikatem o sukcesie), `src/widoki/e2.js` i `src/widoki/e3.js` (miejsce na toast), `src/main.js` (przepływ zapisu, licznik po zamianie, komunikaty), `src/style/app.css` (toast, stan „Zapisywanie…”).

**Czego F06 nie ruszał:** atrapy (`src/atrapa/fetch.js` obsługiwała `POST` i `DELETE` pozycji, sprawdzanie `snapshot_id` oraz scenariusze „blad-zapisu” i „playlista-zmieniona” od karty F00), danych startowych, `zapytania.js` (klasy `BladZapisu` i `BladZmienionejPlaylisty` już w nim były), `playlisty.js`, `dostepnosc.js`, `szukanie.js`, `logowanie.js` ani żadnego istniejącego oczekiwanego wyniku w testach F00, F01, F02, F03, F05, N3 i N6.

**Decyzja planu (D30f) — powtórzony utwór: osobny `POST` na każdą pozycję, od ostatniej do pierwszej.** D8 zapisał ten przypadek jako „jedno wywołanie, `uris` powtarzane” (brzmienie poprawione 26.11.2026 za zgodą właściciela — 2.4). Tak zapisana zamiana nie spełnia F06-KA1: w treści `POST` pole `position` występuje w liczbie pojedynczej, czyli jedna liczba dla całej listy `uris`, więc obie kopie stają obok siebie. To pole `position` przy dodawaniu — nie odrzucone w Fazie A pole `positions` przy usuwaniu, którego aplikacja nie wysyła. Sprawdzone na atrapie dla Podróży: nowa wersja wychodzi na pozycjach 15 i 16, a kryterium i N2 wymagają 15 i 25. Zbudowane inaczej: jeden `POST` na każdą pozycję, w kolejności od najwyższego numeru w dół — wstawienie przesuwa tylko to, co stoi za nim, więc numery jeszcze przed nami pozostają prawdziwe — a potem jedno `DELETE` starego adresu z `snapshot_id` z ostatniego `POST`. Powód takiej kolejności: pierwszeństwo karty nad planem (AGENTS.md), a F06-KA1 i DEC-20 mówią wprost „na każdą z tych pozycji”. Koszt zapisu jednej pozycji zostaje 3 wywołania (D9); każde kolejne wystąpienie to jedno wywołanie więcej. Odrzucone: wstawianie od najniższego numeru (te same dwie kopie obok siebie) i `PUT` z całą zawartością playlisty (traci daty dodania pozostałych pozycji, limit 100 utworów — 2.4). Właściciel zatwierdził poprawkę brzmienia D8 26.11.2026; zapis w 2.4 jest już zgodny z kodem.

**Decyzja planu (D31f) — po udanym zapisie nie wczytujemy wszystkiego od nowa.** Po potwierdzeniu zamiany aplikacja nanosi wynik na dane, które już ma: na zamienionych numerach pozycji stawia wybraną wersję i zapisuje nowy `snapshot_id` playlisty. Licznik i lista na E3 są wyliczane z tych danych, więc same pokazują nowy stan. Powód: ponowne wczytanie wszystkiego to przy 40 playlistach ok. 250 zapytań po jednej zamianie (R4, 2.6), a zamiana zmienia dokładnie te pozycje, które znamy (N2). Odrzucone: pełne odświeżenie po każdym zapisie; odświeżenie samej zamienionej playlisty (6 zapytań zamiast zera, bez nowej informacji). Ryzyko: gdyby ktoś zmienił playlistę między zapisem a kolejnym odczytem, zobaczymy to przy następnym wejściu na E1 („Odśwież”) albo przy następnym zapisie — sprawdzenie `snapshot_id` z D9 go wtedy zatrzyma.

**Decyzja planu (D32f) — toast gaśnie animacją CSS, nie timerem.** `design.md` sekcja 6 wymaga, żeby komunikat o sukcesie znikał po ~3 sekundach. Toast pojawia się raz, przy pierwszym odrysowaniu E2 albo E3 po zapisie, więc nie trzeba go gasić z kodu: znika animacją `toast-znika`, a przy `prefers-reduced-motion` samym kryciem, bez ruchu. Odrzucone: `setTimeout` z ponownym odrysowaniem ekranu — timer trzeba by sprzątać przy każdym przejściu między ekranami i przy wylogowaniu (N6).

**Uwaga z Fazy C (Z7) — nazwany wyjątek od A4: odnowienie tokenu powtarza zapytanie zapisu.** `ponowienia: 0` w `src/spotify/zamiana.js` wyłącza ponawianie po 429, ale nie po 401: `zapytaj` w `src/spotify/zapytania.js` po nieudanej autoryzacji odnawia token i powtarza to samo zapytanie, niezależnie od metody. Przy zapisie jest to dopuszczalne i tak zostaje: 401 znaczy, że pierwsze zapytanie nie zostało wykonane, więc duplikat nie powstaje (weryfikator sprawdził: 25 pozycji, jedna nowa wersja), a użytkownik kliknął „Zapisz” raz, więc N1 jest spełniony. Zapisujemy to, bo karta tego wyjątku nie opisuje, a wniosek F06 o `ponowienia: 0` mówi tylko o 429. Skutek dla F09: ten sam mechanizm zadziała na `PUT`/`DELETE /me/library`; oba kierunki wyglądają na idempotentne, ale karta F09 ma to potwierdzić razem z N2a.

**Weryfikacja Fazy C (26.11.2026) — werdykt WARNING, raport w `docs/weryfikacja/F06.md`.** Przeprowadzona w osobnej sesji, zgodnie z sekcją 13 specyfikacji. Wszystkie kryteria F06-KA1…KA10 spełnione (KA6 to zadanie właściciela), niezmienniki N1–N6 zachowane, testy zielone, powtórzenie z „Podróży” sprawdzone niezależnym skryptem. Dziewięć znalezisk: jedno ważne (Z1) i osiem drobnych.

Naprawione zaraz po weryfikacji: **Z5** (oczekiwanie w teście F06 zawężone do samego przycisku zapisu, żeby nie pękło w karcie F07, gdzie `aria-disabled` jest wymagane na przyciskach odsłuchu), **Z8** (usunięty zbędny próg 100 adresów z mylącym komunikatem; blokada „jeden zapis naraz” rozpoznaje teraz, CO zapisuje, więc zapis innej pozycji nie dostanie wyniku poprzedniego), **Z9** (test sprawdza oba przypadki limitu zapytań, w tym `QUOTA_EXCEEDED`; w teście F06-KA9 jest wskazane, że druga połowa dowodu leży w F01-KA3), **Z7** (opisany wyżej).

Zamknięte 26.11.2026 za zgodą właściciela, razem ze zmianą karty F06: **Z1** — komunikat „Playlista jest bez zmian” z F06-KA3 był nieprawdziwy, gdy `POST` się udał, a `DELETE` zawiódł (na playliście stoją wtedy oba utwory). Kolejność dodaj→usuń (D7) daje trzeci stan, którego karta nie opisywała. F06-KA3 zawęziliśmy do odrzuconego dodania, a trzeci stan dostał własne kryterium **F06-KA11** i własny komunikat: „Nowa wersja została dodana, ale nie udało się usunąć starej. Na playliście stoją teraz obie — sprawdź pozycję [n] w Spotify i spróbuj ponownie.” — brzmienie wzięte z A18, który opisuje ten sam stan dla Polubionych. W kodzie trzeci stan ma własny błąd `BladNiedokonczonejZamiany` z numerami pozycji (`src/spotify/zamiana.js`), tekst stoi w `src/widoki/e4.js`, a przy powtórzonym utworze komunikat wymienia wszystkie pozycje (DEC-20). Aplikacja nie wysyła wtedy nic więcej i nie zmienia licznika. **Z3** — trzy teksty powstałe w kodzie dopisane do karty F06, w „Przypadki brzegowe i błędy”, bo `design.md` sekcja 13 wymaga, by teksty komunikatów mieszkały w kartach. Uznane za niewymagające zmiany: **Z4** (przy braku połączenia komunikat sam mówi „spróbuj ponownie”, a przycisk „Zapisz” zostaje aktywny), **Z6** (zachowanie przy sesji wygasłej w trakcie zapisu weryfikator sprawdził i jest poprawne; karta nie wymaga tu testu).

**Punkt kontrolny do zrobienia przez właściciela (sekcja 5: „pełna ścieżka”).** W trybie atrapy: zapamiętaj licznik, zamień pozycję 12 na „Poranku”, sprawdź komunikat i licznik, potem otwórz „Poranek” i zobacz pozycję 12 oraz liczbę utworów. Kroki są w karcie F06, „Jak sprawdzić ręcznie”. Zamiany na prawdziwym koncie (F06-KA6) nie robimy przed Fazą C i bramką prawdziwych danych z sekcji 7 specyfikacji.

**Druga tura weryfikacji Fazy C (28.11.2026) — werdykt WARNING, raport dopisany do `docs/weryfikacja/F06.md`.** Z1, Z3, Z5, Z6, Z7, Z8 i Z9 zamknięte. Doszły trzy nowe znaleziska i jedno znalezione przy ich naprawianiu:

- **Z10 (ważne) — naprawione.** Komunikat z F06-KA11 podawał numery pozycji sprzed zapisu. Dopóki stary utwór nie zostanie usunięty, nowe wersje stoją dalej: przy pozycjach 15 i 25 na „Podróżach” — na 15 i 26. Użytkownik szukałby więc nowej wersji w złym miejscu. `zapiszZamiane` liczy teraz, gdzie nowa wersja naprawdę stoi (każde wstawienie na niższy numer przesuwa o jedno te wstawione wcześniej), a test porównuje komunikat ze stanem odczytanym z playlisty, nie z arytmetyką wpisaną w oczekiwanie — poprzedni test utrwalał właśnie te złe liczby.
- **Z13 (ważne) — naprawione, znalezione przy naprawie Z10, nie przez weryfikatora.** Ta sama nieprawda była w kroku dodawania: przy powtórzonym utworze pierwsze wstawienie mogło przejść, a drugie paść — playlista miała wtedy 26 pozycji z nową wersją na 25, a użytkownik czytał „Playlista jest bez zmian”. Decyzję o komunikacie podejmuje teraz jedna funkcja `przerwanaZamiana`, na podstawie tego, czy cokolwiek zostało już dodane: nic nie dodano → komunikat z F06-KA3 (prawdziwy), coś stoi → komunikat z F06-KA11.
- **Z4 (drobne) — naprawione, moja wcześniejsza ocena była zła.** Uznałem, że przy braku połączenia wystarczy aktywny „Zapisz”, bo komunikat sam mówi „spróbuj ponownie”. Weryfikator pokazał, że specyfikacja w sekcji 9 wymaga przycisku „Spróbuj ponownie” bez słowa „opcjonalnie”, a notatka w planie nie może przeważyć specyfikacji (pierwszeństwo z AGENTS.md). Komunikat nieudanego zapisu przy braku połączenia ma teraz ten przycisk, i powtarza on zapis, nie wyszukiwanie.
- **Z12 (drobne) — naprawione.** `README.md` i nagłówek pliku testu nie dogoniły podziału na dwa stany zapisu. Punkt karty o „za dużo zapytań” poprawiony 28.11.2026 za zgodą właściciela: który to błąd zapisu, zależy od tego, czy nowa wersja już stoi na playliście.
- **Z11 (drobne) — otwarte.** Wygaśnięcie sesji po udanym dodaniu daje tylko dialog „Sesja wygasła”, choć playlista jest już zmieniona. Zostawione świadomie: karta wymaga tego dialogu (F01-KA5), a kolejny zapis i tak zatrzyma się na sprawdzeniu wersji (A5) i pokaże prawdziwy stan. Do rozstrzygnięcia razem z F09.

**Zmiany karty F06 z 28.11.2026 (za zgodą właściciela).** F06-KA11 obejmuje teraz obie drogi do trzeciego stanu — odrzucone usunięcie i porażkę w połowie dodawania — i opisuje, że numery w komunikacie to pozycje z chwili komunikatu, nie sprzed zapisu, wraz z wariantem mnogim. Punkt o „za dużo zapytań” rozróżnia odmowę przed dodaniem (komunikat z F06-KA3) i po dodaniu (komunikat z F06-KA11).

**Trzecia tura weryfikacji Fazy C (28.11.2026) — werdykt PASS, raport w `docs/weryfikacja/F06.md`.** Z10, Z13 i Z4 zamknięte, każde sprawdzone niezależnym skryptem na atrapie: komunikat trzeciego stanu podaje prawdziwe numery także dla czterech wystąpień i dla pozycji sąsiadujących, porażka w połowie dodawania daje komunikat z F06-KA11, a brak dodania — komunikat z F06-KA3. Weryfikator ocenił też jakość testów: popsuł kod na osiem sposobów i każde psucie zostało złapane; wzorzec, który przepuścił Z10 (oczekiwanie porównywane z arytmetyką wpisaną w test, a nie ze stanem playlisty), zniknął. Z11 zostaje otwarte świadomie i uzasadnienie się broni, bo karta ma pierwszeństwo nad planem, a specyfikacja o tym milczy.

- **Z14 (drobne) — naprawione w części dotyczącej kodu.** Przy zerwanym połączeniu po udanym dodaniu komunikat z F06-KA11 nie miał przycisku „Spróbuj ponownie”, którego sekcja 9 specyfikacji wymaga bezwarunkowo; `komunikatZapisu` sprawdza teraz przyczynę przerwania i dokłada przycisk. Zostaje część dokumentowa: F06-KA11 brzmi bezwarunkowo, a kod ma jeden nazwany wyjątek — wygaśnięcie sesji wyprzedza trzeci stan (dialog z F01-KA5). Dziś stoi to tylko w komentarzu i w tym planie, czyli w dokumencie o najniższym pierwszeństwie, który ogranicza kryterium o wyższym. Do dopisania jednym zdaniem w karcie, za zgodą właściciela.
- **Resztka Z12 — naprawiona.** `README.md` miał starą datę i werdykt Fazy C, a opis tego, co powstało w sesji F06, nie wymieniał F06-KA11.

**Stan po sesji F07 (28.11.2026) — druga wersja.** Pierwszą wersję F07 (wbudowany odtwarzacz w ramce, D33f–D35f) właściciel odrzucił tego samego dnia i wskazał wzór: `prototyp/prototyp_v5.html`, zakładka „Wybierz zamiennik”, oraz `prototyp/s1.png`. Druga wersja odtwarza go: wiersz wersji ▶ | tytuł nad wykonawcą | album | rok | stan; ▶ odtwarza przez Web Playback SDK, grająca wersja ma pauzę na zielonym kole i „Odtwarzanie…”, ponowne ▶ wstrzymuje („Wstrzymano”) i wznawia. Na dole ekranu pasek: tytuł i „wykonawca · album · rok”, ⟲10, pauza/wznów, 10⟳, suwak z czasem, dopisek A16 i ■. Kliknięcie w wiersz wybiera wersję zieloną ramką i „✓ Wybrano”. Koniec utworu zamyka pasek, pauza z innego urządzenia daje „Wstrzymano”. Wyjście z E4 zatrzymuje odtwarzanie, wylogowanie odłącza urządzenie SDK. Bez Premium albo bez uprawnień do odtwarzania ▶ są nieaktywne, z informacją nad listą (bez uprawnień — z przyciskiem „Zaloguj ponownie”). Link „PLAY ON SPOTIFY” usunięty.

Co powstało i co zmienione: `src/spotify/odtwarzacz.js` przepisany na SDK (stan odsłuchu z pozycją i długością, pauza, przewijanie, koniec utworu, błędy SDK; `silnikSdk` i `silnikNaAtrapie`), `src/widoki/e4.js` (nowy wiersz, pasek odtwarzacza, informacja o uprawnieniach, bez linku), `src/main.js` (obsługa paska, suwaka, wyboru wierszem, odświeżanie pozycji co 0,5 s bez przerysowania ekranu, podpięcie SDK, eksport `kliknieto` dla testów), `src/spotify/logowanie.js` (dwa nowe uprawnienia, zapamiętanie przyznanych uprawnień, `czyMaUprawnieniaOdsluchu`, `tokenDlaOdtwarzacza`), `src/atrapa/fetch.js` (atrapa tokenu przyznaje pełny zestaw uprawnień; `atrapa.uprawnienia` do testu ich braku), `src/style/app.css`, `testy/f07-odsluch.test.js` (48 testów, w tym blok przez prawdziwą obsługę kliknięcia i silnik SDK na udawanym `Spotify.Player`).

**Zmienione oczekiwania w istniejących testach — obie za zgodą właściciela.** (1) `f01-logowanie.test.js`: liczba uprawnień 5 → 7, a `streaming` i `user-modify-playback-state` wyszły z listy zakazanych — zapowiadał to tytuł testu i D17. (2) `f05-zamienniki.test.js`, F05-KA6: zamiast „każdy wiersz ma link »PLAY ON SPOTIFY«” test sprawdza, że linku nie ma — polecenie właściciela P1 (D37f). Logo w stopce sprawdza bez zmian drugi test F05-KA6.

**Decyzje D33f, D34f i D35f — wycofane 28.11.2026.** Zastępuje je D36f. W skrócie, co mówiły: D33f — odsłuch wbudowanym odtwarzaczem w ramce zamiast SDK; D34f — ramka poza `#aplikacja`, żeby przeżyła odrysowanie; D35f — ▶ nie zielony, bo zieleń należy do „Zapisz”. Przyczyna wycofania: błędnie odczytałem kartę — „standardowy player Spotify na dole strony” znaczył pasek z prototypu v5, nie ramkę. D35f odwraca prototyp, w którym ▶ grającej wersji jest zielony.

**Decyzja planu (D36f) — odsłuch przez Web Playback SDK z paskiem jak w prototypie v5.** Źródło: decyzja właściciela z 28.11.2026 („player ma wyglądać i działać jak w prototypie”). Prototyp gra przez SDK, a tylko SDK daje pełne utwory i własne sterowanie (pauza, ±10 s, suwak, pozycja). Uprawnienia: `streaming` oraz `user-modify-playback-state` — tego drugiego prototyp nie prosi, ale dokumentacja Spotify wymaga go dla `PUT /me/player/play` (2.7). O `user-read-email`, o które prosi prototyp, nie prosimy (2.7, specyfikacja sekcja 6). Pasek rysuje widok E4 razem z ekranem; pozycję i suwak `main.js` odświeża co 0,5 s bez przerysowania, żeby przeciągany suwak nie uciekał. Odrzucone: wbudowany odtwarzacz w ramce (D33f — 30 s bez sesji Premium w przeglądarce i brak własnego paska) i ramka ukryta pod własnym paskiem (cudza ramka schowana przed użytkownikiem i dalej 30 s).

**Decyzja planu (D37f) — bez linku „PLAY ON SPOTIFY”.** Polecenie właściciela P1 z 28.11.2026 („dla mnie zbędny”). Ryzyko nazwane w specyfikacji (sekcja 9): wytyczne Spotify z 2.12 wymagają linku przy metadanych, więc przy ewentualnej weryfikacji aplikacji przez Spotify może wrócić. Atrybucją E4 zostaje logo w stopce (F05-KA6). Z linkiem znika jedyny angielski napis i wyjątek od A9.

**Decyzja planu (D38f) — wybór całym wierszem z zieloną ramką.** Polecenie właściciela P2 i prototyp v5. Pod spodem zostają natywne pola `radio`, schowane wizualnie: dają obsługę klawiatury i czytnika ekranu bez własnego kodu, a test F05 liczy dokładnie jedno `checked` na ekranie — dlatego nie `role="radio"` z `aria-checked` jak w prototypie. Tekst na pasku ma 14 px, nie 12 px jak w prototypie, bo `design.md` sekcja 3 zabrania mniejszego.

**Jak sprawdzano.** `npm test` dalej nie da się uruchomić w środowisku agenta; testy szły lokalną namiastką `vitest`: 298 testów, zero niezdanych (48 z F07). Kod popsuto na 18 sposobów (m.in. brak sprawdzenia Premium i uprawnień, brak zatrzymania przy wyjściu, ▶ bez pauzy, skok liczony od zera, przewijanie za koniec, koniec utworu bez zamknięcia, brak ramki i „✓ Wybrano”, wiersz, który nie wybiera, przewijanie aktywne przed startem, SDK na złym urządzeniu, wylogowanie bez odłączenia) — wszystkie złapane. „Wiersz nie wybiera” złapał się dopiero po teście przez prawdziwą obsługę kliknięcia (`kliknieto`), bo widok sam z siebie nie wie, czy kliknięcie działa. Wygląd sprawdzony zrzutem ekranu E4 w Chrome (grająca i wybrana wersja, wstrzymana i inna wybrana) — zgodny z `s1.png`. **Właściciel ma uruchomić `npm test` u siebie.**

**Decyzja planu (D39f) — `user-read-email` dla Web Playback SDK.** Pierwsza próba F07-KA7 (28.11.2026): na prawdziwym koncie każde ▶ dawało „Nie udało się odtworzyć”. Najbardziej prawdopodobna przyczyna: SDK odrzuca token bez `user-read-email` (2.7). Właściciel zdecydował dodać uprawnienie. E-mail nie trafia do danych konta — pilnuje tego istniejący test F01 („bez e-maila”). Razem z tym: (1) przyczyna każdego błędu odsłuchu idzie do konsoli przeglądarki jako `[Spotify tools] Odsłuch nie zadziałał: …` — nazwa błędu, komunikat SDK i kod odpowiedzi, bez tokenu (`opisPrzyczyny` w `src/spotify/odtwarzacz.js`); (2) odpowiedź 404 na „odtwórz” zaraz po `ready` (Spotify jeszcze nie widzi nowego urządzenia) jest ponawiana dwa razy co 0,7 s — inne błędy nie. Zmienione oczekiwanie w `f01-logowanie.test.js`: 7 → 8 uprawnień, `user-read-email` wyszło z listy zakazanych. Uwaga: SDK nie działa w oknach opartych na Electronie bez licencji Widevine — F07-KA7 sprawdzać w zwykłym Chrome albo Edge.

**Następny krok: F07-KA7 na prawdziwym koncie** (wylogowanie i ponowne logowanie dla nowych uprawnień, odsłuch, pauza, ±10 s, suwak, P3), **potem bramka prawdziwych danych z sekcji 7 specyfikacji i F06-KA6** — pierwsza zamiana na kopii playlisty na prawdziwym koncie właściciela. Potem karta F09 Polubione utwory. Raport z obu tur: `docs/weryfikacja/F06.md`. Z1, Z7 i Z8 dotyczą także F09, bo zapis do Polubionych to druga droga zapisu — a A18 opisuje trzeci stan tylko dla Polubionych, więc F09 ma już wzór po obu stronach. F09 dostaje z F06 gotowy wzór zapisu i pliki niezmienników N1, N2, N4, N5; sama zakłada N2a i własne pliki dla wyjątku z A17. Pierwszy krok F09 zostaje bez zmian: sprawdzić na prawdziwym koncie kształt odpowiedzi `GET /me/tracks` oraz `PUT`/`DELETE /me/library` (2.17).

---

## 10. Pytania i zmiany do zatwierdzenia

### P1 · ROZSTRZYGNIĘTE 23.11.2026 — powtórzony niedostępny utwór
Właściciel wybrał wariant **(a)**: jedno kliknięcie „Zamień” wstawia wybraną wersję na **wszystkie** pozycje, na których ten sam niedostępny utwór stoi na tej playliście. Odrzucone: (b) trzeci krok przywracający usunięty utwór, (c) powtórzone utwory poza zakresem MVP.

**ZAMKNIĘTE 25.11.2026.** Właściciel potwierdził zgodę, a sprawdzenie plików pokazało, że wszystkie sześć zmian było **już wpisanych**: DEC-20 (specyfikacja, sekcja 11), A7 w nowym brzmieniu, N2 i N4 w nowym brzmieniu (specyfikacja sekcja 7 oraz `AGENTS.md`), F03-KA4, F06-KA1 i nowe F06-KA10. Nic nie zostało do przepisania; brzmienie niżej zostaje jako zapis tego, co zostało wpisane.

Zgodnie z `AGENTS.md` nie zmieniam specyfikacji ani kart sam. Poniżej dokładne brzmienie — **sześć miejsc w trzech plikach**.

**1. `docs/specyfikacja.md`, sekcja 11 — nowa decyzja**
> DEC-20 · 23.11.2026: Zamiana obejmuje wszystkie wystąpienia tego samego niedostępnego utworu na tej samej playliście; jedno kliknięcie „Zamień” wstawia wybraną wersję na każdą z tych pozycji — źródło: odpowiedź właściciela na pytanie P1 z Fazy A (wariant a). Powód: Spotify usuwa utwór z playlisty tylko po adresie, nie po numerze pozycji, więc usunięcie jednego z dwóch identycznych utworów nie jest możliwe (`docs/plan.md`, 2.4). Zmienia A7, N2, N4, F03-KA4 i F06-KA1. Odrzucone: (b) trzeci krok przywracający usunięty utwór — ryzyko utraty drugiego wystąpienia; (c) powtórzone utwory poza zakresem MVP.

**2. `docs/specyfikacja.md`, sekcja 11 — A7 w nowym brzmieniu**
> A7: Ten sam niedostępny utwór stojący kilka razy na **tej samej** playliście to jeden wiersz na E3, z dopiskiem „2 wystąpienia (pozycje 15 i 25)”, i jedna zamiana, która wstawia wybraną wersję na wszystkie te pozycje (DEC-20). Ten sam utwór na **różnych** playlistach to osobne wiersze i osobne zamiany („Zamień wszędzie” — Później).

**3. `docs/specyfikacja.md` sekcja 7 i `AGENTS.md` — N2 w nowym brzmieniu (pierwsze zdanie)**
> N2: Jedna zamiana zmienia dokładnie te pozycje, na których stoi wybrany niedostępny utwór na tej playliście — zwykle jedną, a przy powtórzeniu wszystkie jego wystąpienia (DEC-20): niedostępny utwór znika, wybrany stoi na tych samych numerach pozycji, pozostałe utwory i ich kolejność są bez zmian.

Reszta N2 (test, wyjątek dla Polubionych z A17) zostaje bez zmian.

**4. `docs/specyfikacja.md` sekcja 7 i `AGENTS.md` — N4 w nowym brzmieniu**
> N4: Po udanej zamianie licznik na E1 jest mniejszy dokładnie o liczbę zamienionych pozycji (zwykle 1; przy powtórzonym utworze o liczbę jego wystąpień, DEC-20), a po nieudanej — bez zmian.

**5. `docs/funkcje/F03-playlista-i-niedostepne.md` — F03-KA4 w nowym brzmieniu**
> F03-KA4 [test]: Gdy dane startowe mają 12 niedostępnych pozycji na playlistach, to E3 pokazuje **11 wierszy**, a utwór stojący dwa razy na Podróżach ma **jeden** wiersz z dopiskiem „2 wystąpienia (pozycje 15 i 25)”.

Licznik na E1 zostaje 12 — liczy pozycje, nie wiersze, więc F02-KA1 bez zmian.

**6. `docs/funkcje/F06-zapis-zamiany.md` — F06-KA1 i nowe F06-KA10**
> F06-KA1 [test]: … to samo dla pozycji pierwszej i ostatniej; dla pozycji 15 na Podróżach wybrana wersja stoi **i na 15, i na 25**, liczba utworów to nadal 25, a pozostałe pozycje są bez zmian (N2, DEC-20).
>
> F06-KA10 [test]: Gdy użytkownik zamieni powtórzony utwór na Podróżach, to licznik spada z 12 do 10, a z E3 znika jeden wiersz (N4, DEC-20).

### P2 · ROZSTRZYGNIĘTE 25.11.2026 — nazwa aplikacji i wytyczne marki Spotify (DEC-12, R9)
**Decyzja właściciela:** nazwa „Spotify tools” **zostaje**, ryzyko R9 przyjęte świadomie. Dotyczy to także adresu publicznego z F08. Ograniczenia zostają bez zmian: dopisek A16 na E0 i w stopce każdego ekranu, własne logo i własny odcień zieleni (DEC-18 punkt 4). Specyfikacja (sekcja 9, DEC-12, R9) już to odzwierciedla — dopisane tylko potwierdzenie daty.

Aktualne wytyczne Spotify mówią wprost, że nazwa aplikacji nie może zawierać słowa „Spotify” ani używać znaków towarowych Spotify w nazwie produktu czy witryny (źródło w 2.12). DEC-12 zostawia nazwę „Spotify tools” i przyjmuje ryzyko, ale wtedy ryzyko było ogólne, a teraz jest to konkretna, nazwana reguła. Skutek dotyczy też adresu publicznego z F08 (nazwa w adresie `*.vercel.app`). Zostawiamy nazwę i przyjmujemy ryzyko świadomie, czy zmieniamy ją przed F08? Dopisek „Nieoficjalne narzędzie, niezwiązane ze Spotify” (A16) i własny odcień zieleni (DEC-18) ograniczają ryzyko, ale nie usuwają niezgodności samej nazwy. Decyzja jest Twoja — ja tylko zgłaszam, co mówi dokumentacja.

### P3 · ODŁOŻONE PONOWNIE 28.11.2026 do F07-KA7 — odsłuch a muzyka na innym urządzeniu (R8)
**Decyzja właściciela z 28.11.2026:** budujemy F07 bez informacji na E4; właściciel sprawdza zachowanie na swoim koncie w ramach F07-KA7 i wtedy ustalamy, czy i jak o tym napisać. Odsłuch idzie przez Web Playback SDK (D36f), czyli przez nowe urządzenie Spotify Connect, więc przerwanie muzyki na telefonie jest prawdopodobne (2.7). Przypadek „pauza z innego urządzenia” aplikacja już obsługuje: wiersz pokazuje „Wstrzymano”.

**Zapis z 25.11.2026 (dla kontekstu):** decyzja właściciela — niech poczeka. Pytanie wraca przy budowie F07; do tego czasu nic z niego nie wynika dla F02–F06.

Dokumentacja nie mówi, co się stanie, gdy klikniesz ▶ w aplikacji, a na telefonie gra muzyka. Odtwarzacz w przeglądarce jest nowym urządzeniem Spotify Connect, więc najprawdopodobniej przejmie odtwarzanie i muzyka na telefonie zamilknie. Na atrapie tego nie sprawdzę. Zgoda, żeby zbudować F07 z informacją na E4 w stylu „Odsłuch przeniesie odtwarzanie do tej karty przeglądarki”, a Ty sprawdzisz to w F07-KA7 na swoim koncie i wtedy ustalimy ostateczny tekst?

### P4 · ROZSTRZYGNIĘTE 25.11.2026 — atrybucja Spotify nie ma swojej karty
**Decyzja właściciela:** tak, wariant z propozycji. Wpisane 25.11.2026: **F03-KA8** (pełne logo Spotify w stopce E2 i E3, co najmniej 70 px, wspólny element stopki) i **F05-KA6** (link „PLAY ON SPOTIFY” przy każdej wersji na E4, otwierany w nowej karcie, plus logo w stopce E4). Etykieta linku po angielsku to **nazwany wyjątek od A9** — dopisany do specyfikacji, sekcja 9. Karta F08 nie dostaje własnego kryterium: publikuje ekrany, które atrybucję już mają.

Sekcja 9 specyfikacji i `design.md` sekcja 11 wymagają logo Spotify przy treściach ze Spotify i linku „Otwórz w Spotify”, a wytyczne są konkretne: pełne logo (znak plus napis), nie mniejsze niż 70 px, zielone tylko na czarnym lub białym tle, i jedna z etykiet „OPEN SPOTIFY” / „PLAY ON SPOTIFY” / „LISTEN ON SPOTIFY” — czyli po angielsku, choć interfejs jest polski (A9). Żadna karta nie ma na to kryterium akceptacji. Proponuję: logo Spotify w stopce każdego ekranu z metadanymi (dochodzi do F03) i link „Otwórz w Spotify” przy każdej wersji na E4 (dochodzi do F05), z angielską etykietą zgodnie z wytycznymi. Dopisujemy te dwa kryteria do kart F03 i F05, czy wolisz inne rozwiązanie?

### Czego nie pytam, bo Faza A rozstrzygnęła
R1 (wykrywanie niedostępnych) — TAK, przez `is_playable` z `market`. R8 (odsłuch) — TAK, Premium i `streaming`, bez uprawnienia do e-maila. A17 (data polubienia) — NIE da się zachować, informacja zostaje na stałe. F01-KA5 (wygaśnięcie tokenu) — odnawianie bez utraty ekranu. R7 (5 osób, Premium właściciela) — potwierdzone co do słowa. Wariant (c) z Q13 (szerszy dostęp) — ostatecznie nieosiągalny, 250 tys. użytkowników miesięcznie.

---

**Stan sekcji 10 na 25.11.2026: P1, P2 i P4 zamknięte, P3 odłożone do F07. Nic z tej sekcji nie blokuje już budowy.**
