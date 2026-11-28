# Specyfikacja MVP: Spotify tools
Wersja 1 · 23.11.2026 · Źródła: docs/brief.md, prototyp/prototyp_v4.html, docs/wnioski-z-testow.md (na podstawie notatek właściciela z testów prototypu), design.md, odpowiedzi właściciela na Q1–Q14 oraz akceptacja założeń (22.11.2026 i 23.11.2026), dokumentacja Spotify for Developers (zmiany trybu deweloperskiego z 6.02.2026 i 23.07.2026 — linki w sekcji 12)
Przygotowano według: prompt-systemowy-bazowej-specyfikacji-M2-01.md (wersja 2.0)

> **Status: wersja 1, zaakceptowana przez właściciela projektu 23.11.2026.**
> - rozstrzygnięte: Q1–Q14 (szczegóły w sekcji 12);
> - zaakceptowane: założenia A1–A19, niezmienniki N1–N6 i N2a, decyzje DEC-1–DEC-20 (sekcje 7 i 11; DEC-20 dodana 23.11.2026 po Fazie A);
> - pytań otwartych blokujących budowę nie ma; ryzyka R1–R9 sprawdza Faza A (sekcja 8), zaczynając od R1;
> - dokumenty towarzyszące: karty w `docs/funkcje/`, `AGENTS.md`, `CLAUDE.md`, `README.md`, `docs/wnioski-z-testow.md`.
>
> **Przegląd danych:** w materiałach nie widzę danych prawdziwych osób, klientów, haseł ani kluczy. Testerzy w notatkach są już oznaczeni (Tester 1, Tester 2 → w tym dokumencie T1, T2). Dane w prototypie są fikcyjne.

---

## 1. Cel i użytkownicy
Spotify tools jest dla właściciela konta Spotify, który ma kilkadziesiąt playlist po kilkaset utworów i chce co jakiś czas „posprzątać” je z utworów, które przestały być dostępne (na playliście są szare i nie da się ich odsłuchać). Dziś zauważa taki utwór mniej więcej raz w miesiącu, ale przy tej skali trudno nad tym zapanować. Aplikacja zbiera niedostępne utwory ze wszystkich playlist w jednym miejscu, podpowiada dostępne wersje tego samego utworu (inny album, inny rok) i po kliknięciu „Zapisz” wstawia wybraną wersję w miejsce niedostępnej, na tej samej pozycji na playliście. Użytkownik korzysta z aplikacji wtedy, kiedy ma ochotę, w przeglądarce na komputerze. Z aplikacji korzysta właściciel projektu i jego znajomi, każdy na swoim koncie Spotify (DEC-6); najwyżej 5 osób: właściciel i 4 znajomych (DEC-14).

## 2. Co pokazały testy
Testy: 2 osoby (T1, T2) na prototypie (DEC-16). Notatki nie mówią, kim byli testerzy wobec grupy docelowej (czy mają własne duże playlisty w Spotify) ani czy potwierdziło się założenie z briefu (licznik −1, nowy utwór na miejscu starego) — traktuję je jako niesprawdzone (R3). Prototyp w wersji v4 zawiera już obie zmiany wynikające z testów.

| ID | Obserwacja | Wniosek | Decyzja | Gdzie |
|---|---|---|---|---|
| W1 | T1: „Gdy wchodzę na playlistę, nie wiem co zrobić. Mam tylko listę utworów.” W notatkach oznaczone jako wzorzec; z notatek wynika jedna wypowiedź (1 z 2 testerów) — Q7 | Użytkownik szuka naprawy tam, gdzie widzi szary utwór, czyli na playliście, a nie tylko na liście utworów niedostępnych | Zmiana: przy każdym niedostępnym utworze na playliście przycisk „Zamień”, który otwiera wybór zamiennika i po zapisie wraca na playlistę (jest w prototypie v4) | E2, E4, F03, F05 |
| W2 | T2: brakuje pełnej ścieżki przejść między ekranami, widać tylko bieżący i poprzedni poziom. Pojedyncza opinia (1 z 2) | Użytkownik chce wrócić do dowolnego wcześniejszego ekranu jednym kliknięciem; pojedynczy sygnał | Zmiana: ścieżka nawigacji („Playlisty › Poranek › Wybierz zamiennik”) na górze każdego ekranu (jest w prototypie v4); do sprawdzenia w kolejnych testach | wszystkie ekrany, sekcja 9 |

**Założenia z briefu:**
- *O użyteczności* (po podmianie licznik maleje o 1, a niedostępny utwór jest zastąpiony) — w notatkach brak wyniku: **niepotwierdzone** (Q7, R3).
- *O technologii* (plik HTML pokaże całą ścieżkę bez serwera) — prototyp v4 pokazuje całą ścieżkę na danych fikcyjnych; potwierdzone na poziomie prototypu. Nie mówi nic o tym, czy to samo da się zrobić na prawdziwym koncie Spotify (R1).

## 3. Zakres MVP
**Główna ścieżka MVP:** właściciel konta Spotify → loguje się przez Spotify → widzi swoje playlisty i licznik utworów niedostępnych → wybiera niedostępny utwór (z listy zbiorczej albo z playlisty) → porównuje do 5 dostępnych wersji → klika „Zapisz” → na prawdziwej playliście w Spotify nowa wersja stoi na miejscu starej, a licznik maleje o 1.

**Czas na pierwszą wersję:** około 6 godzin pracy z Claude Code (DEC-17, zmienia DEC-10).

**W MVP:**
- logowanie i wylogowanie przez konto Spotify (logowanie zapewnia Spotify, nie aplikacja);
- odczyt playlist użytkownika w pełnej skali (kilkadziesiąt playlist po kilkaset utworów) i wykrywanie utworów niedostępnych;
- E1 Playlisty z licznikiem, E2 Playlista z przyciskiem „Zamień” (W1), E3 Utwory niedostępne, E4 Wybierz zamiennik; E2 i E3 w jednej karcie F03 (DEC-5);
- wyszukiwanie do 5 dostępnych wersji: ten sam tytuł i wykonawca; gdy ich brak — ten sam tytuł bez warunku na wykonawcę, z komunikatem (brief, prototyp);
- zapis zamiany na prawdziwej playliście w Spotify, na tej samej pozycji;
- ścieżka nawigacji na każdym ekranie (W2);
- odsłuch wersji bezpośrednio w aplikacji na E4, dla kont Premium (DEC-7) — MVP-2;
- „Polubione utwory” sprawdzane i porządkowane jak playlista (DEC-15, F09) — MVP-2;
- publikacja w internecie i dostęp dla najwyżej 5 osób (właściciel i 4 znajomych), każdej na własnym koncie Spotify (DEC-6, DEC-14) — MVP-2.

**Plan czasu (szacunek):**
| Krok | Czas | Co masz po tym kroku |
|---|---|---|
| Faza A: sprawdzenie API Spotify i odtwarzania (R1, R8) i plan | ok. 45 min | wiesz, czy główna ścieżka i odsłuch są możliwe; plan w docs/plan.md |
| F00 Fundament | ok. 30 min | projekt uruchamia się lokalnie na atrapie |
| F01 Logowanie | ok. 25 min | logujesz się swoim kontem |
| F02 Playlisty i licznik | ok. 35 min | **pierwszy punkt kontrolny:** widzisz licznik niedostępnych na prawdziwym koncie |
| F03 Playlista i lista niedostępnych | ok. 25 min | widzisz, gdzie są niedostępne utwory |
| F05 Zamienniki | ok. 35 min | **drugi punkt kontrolny:** widzisz propozycje wersji, nic się jeszcze nie zmienia |
| F06 Zapis zamiany | ok. 30 min | **trzeci punkt kontrolny:** pełna ścieżka dla Ciebie: licznik −1, nowy utwór na miejscu starego |
| F09 Polubione utwory | ok. 25 min | Polubione utwory na liście playlist, w liczniku i z zamianą |
| Faza C: weryfikacja F06 i F09 | ok. 20 min | raport przed pierwszą zamianą na prawdziwej playliście i w Polubionych |
| F07 Odsłuch w aplikacji | ok. 40 min | odsłuch wersji na E4 (konta Premium) |
| F08 Publikacja i dostęp dla kilku osób | ok. 25 min | aplikacja pod adresem w internecie, inne osoby logują się swoimi kontami |
| Faza C: weryfikacja całego MVP | ok. 15 min | raport przed udostępnieniem innym osobom |
| **Razem** | **ok. 5 h 50 min** | |

Plan mieści się w 6 godzinach (DEC-17) z zapasem około 10 minut. Kolejność jest tak ułożona, że po F02 i po F05 masz działające narzędzie tylko do odczytu, które niczego nie zmienia na playlistach, a po F06 pełną ścieżkę dla siebie. F09, F07 i F08 (MVP-2) są na końcu; F07 i F08 zależą od sprawdzenia w Fazie A (R7, R8).

**Później:**
- dostęp dla pozostałych 6 znajomych — tryb deweloperski Spotify dopuszcza 5 osób na aplikację (DEC-14, R7);
- weryfikacja Fazy C dla każdej karty osobno — przy tym czasie weryfikujemy tylko F06 i całe MVP (R6);
- wersja na telefon — brief wyklucza ją z zakresu; układ ma się nie psuć na wąskim ekranie (sekcja 9), ale nie projektujemy jej osobno;
- „Zamień wszędzie” — jedna decyzja dla tego samego utworu na kilku playlistach; wygodne przy skali, ale brak źródła w materiałach;
- cofnięcie zamiany w aplikacji — brak w materiałach; do czasu wdrożenia użytkownik cofa zmianę w Spotify;
- automatyczne sprawdzanie i powiadomienia (np. raz w miesiącu) — brief opisuje użycie „kiedy ma ochotę”;
- historia zamian między sesjami — brief wyklucza zapis między sesjami w prototypie, a MVP nie potrzebuje własnej bazy;
- Mapa ekranów z prototypu — widok dla twórcy prototypu, nie dla użytkownika.

## 4. Role i uprawnienia
Jedna rola. Aplikacja nie ma własnych kont ani administratora. Z aplikacji korzysta najwyżej 5 osób: właściciel i 4 znajomych (DEC-14); każdy loguje się swoim kontem Spotify i widzi wyłącznie swoje playlisty. Dostęp do aplikacji w trybie deweloperskim Spotify nadaje właściciel projektu w panelu Spotify, poza aplikacją; Spotify dopuszcza najwyżej 5 osób na jedną aplikację (R7). Odsłuch działa tylko dla kont Premium (DEC-7, A14).

| Rola | Co widzi | Co tworzy | Co zmienia | Co usuwa |
|---|---|---|---|---|
| Użytkownik (właściciel konta Spotify) | swoje playlisty i ich utwory, zgodnie z uprawnieniami, które nadał aplikacji w Spotify | nic | pozycję z niedostępnym utworem na playliście, którą może edytować (A2) — tylko po kliknięciu „Zapisz” | niedostępny utwór tylko w ramach zamiany; nigdy sam, bez wstawienia zamiennika (N2) |

## 5. Ekrany i ścieżki
| ID | Ekran | Rola | Z prototypu | Funkcje |
|---|---|---|---|---|
| E0 | Logowanie („Zaloguj przez Spotify”) | użytkownik | nowy | F01 |
| E1 | Playlisty (lista playlist z „Polubionymi utworami” na początku, przycisk „Utwory niedostępne” z licznikiem, stan wczytywania) | użytkownik | zmieniony: pełna skala, wskaźnik postępu (A6), Polubione utwory (DEC-15) | F02, F09 |
| E2 | Playlista (utwory, niedostępne na szaro z przyciskiem „Zamień”) | użytkownik | bez zmian względem v4 (W1) | F03 |
| E3 | Utwory niedostępne (lista ze wszystkich playlist, stan pusty) | użytkownik | bez zmian | F03 |
| E4 | Wybierz zamiennik (do 5 wersji, odsłuch, „Zapisz”, „Anuluj”) | użytkownik | bez zmian; odsłuch prawdziwy, tylko Premium (DEC-7) | F05, F06, F07 |

**Główna ścieżka:** E0 → E1 → (E3 → E4 → zapis → powrót do E3) albo (E2 → „Zamień” → E4 → zapis → powrót do E2). Po zapisie komunikat „Zapisano. Utwór został zastąpiony.” i licznik na E1 mniejszy o 1. „Anuluj” wraca do ekranu, z którego użytkownik przyszedł, bez zmian. Ścieżka nawigacji na każdym ekranie (W2): np. „Playlisty › Utwory niedostępne › Wybierz zamiennik” albo „Playlisty › Poranek › Wybierz zamiennik”.

Stany puste i błędy opisują karty.

## 6. Model danych
Aplikacja nie ma własnej bazy danych. Wszystkie dane pochodzą z konta Spotify użytkownika i tam zostają; aplikacja je odczytuje i zmienia wyłącznie przez Spotify. Poniżej kształt danych, na którym pracują karty i atrapa Spotify w testach.

### Konto Spotify
Zalogowany użytkownik; aplikacja zna go tylko w czasie sesji.

| Pole | Znaczenie | Typ | Wymagane | Przykład fikcyjny | Kategoria danych | Kto ustawia | Kto widzi |
|---|---|---|---|---|---|---|---|
| identyfikator | identyfikator konta w Spotify | tekst | tak | „uzytkownik-testowy-a” | osobowe | Spotify | tylko aplikacja w sesji użytkownika |
| nazwa wyświetlana | nazwa pokazana przy przycisku „Wyloguj” | tekst | nie | „Użytkownik A” | osobowe | użytkownik (w Spotify) | użytkownik |
| kraj konta | potrzebny do ustalenia, czy utwór jest dostępny dla tego użytkownika | wybór z listy krajów | tak | PL | osobowe | Spotify | tylko aplikacja w sesji |
| konto Premium | czy pokazać odsłuch w aplikacji (DEC-7) | tak/nie | tak | tak | osobowe | Spotify | tylko aplikacja w sesji |

Adres e-mail, data urodzenia i inne dane konta **nie są pobierane**. Zastrzeżenie z R8 się sprawdziło: odtwarzanie w aplikacji wymaga uprawnienia obejmującego e-mail (`user-read-email`) — Faza A tego nie wykazała, wyszło na prawdziwym koncie 28.11.2026 (plan D39f). Aplikacja o nie prosi, ale e-maila nie odczytuje, nie wyświetla ani nie zapisuje (minimalizacja, sekcja 7); dane konta w aplikacji to tylko identyfikator, nazwa, kraj i rodzaj konta.

### Playlista
Playlista należąca do użytkownika albo przez niego obserwowana. „Polubione utwory” to w Spotify biblioteka, a nie playlista; aplikacja pokazuje je jak playlistę (DEC-15) z różnicami z A17–A19: rodzaj „polubione”, zawsze możliwa edycja, kolejność według daty polubienia (najnowsze na górze), bez pola „wersja”.

| Pole | Znaczenie | Typ | Wymagane | Przykład fikcyjny | Kategoria danych | Kto ustawia | Kto widzi |
|---|---|---|---|---|---|---|---|
| identyfikator | identyfikator playlisty w Spotify | tekst | tak | „pl-poranek” | zwykłe | Spotify | aplikacja |
| nazwa | nazwa playlisty | tekst | tak | „Poranek” | treść konta użytkownika | użytkownik (w Spotify) | użytkownik |
| liczba utworów | ile pozycji ma playlista | liczba | tak | 25 | zwykłe | Spotify | użytkownik |
| możliwa edycja | czy użytkownik może zmieniać tę playlistę (własna lub współtworzona) | tak/nie | tak | tak | zwykłe | Spotify | aplikacja (A2) |
| wersja | oznaczenie stanu playlisty w Spotify, zmienia się przy każdej zmianie | tekst | tak (poza Polubionymi) | „v-0003” | zwykłe | Spotify | aplikacja (A5) |
| rodzaj | zwykła playlista albo „Polubione utwory” | wybór: playlista, polubione | tak | polubione | zwykłe | aplikacja | aplikacja (DEC-15) |

### Pozycja na playliście
Miejsce utworu na konkretnej playliście. Ten sam utwór może być na kilku playlistach i kilka razy na jednej.

| Pole | Znaczenie | Typ | Wymagane | Przykład fikcyjny | Kategoria danych | Kto ustawia | Kto widzi |
|---|---|---|---|---|---|---|---|
| playlista | do której playlisty należy | odwołanie do Playlisty | tak | „Poranek” | zwykłe | Spotify | użytkownik |
| numer pozycji | miejsce na playliście, od 1 | liczba | tak | 4 | zwykłe | użytkownik (w Spotify), aplikacja (przy zamianie zachowuje numer) | użytkownik |
| utwór | który utwór stoi na tej pozycji | odwołanie do Utworu | tak | „Ostatni deszcz” | zwykłe | użytkownik; aplikacja tylko przez zamianę | użytkownik |
| rodzaj | utwór, plik lokalny albo odcinek podcastu | wybór z listy | tak | utwór | zwykłe | Spotify | aplikacja (A8) |

### Utwór
Utwór w katalogu Spotify.

| Pole | Znaczenie | Typ | Wymagane | Przykład fikcyjny | Kategoria danych | Kto ustawia | Kto widzi |
|---|---|---|---|---|---|---|---|
| identyfikator | identyfikator utworu w Spotify | tekst | tak | „tr-0042” | zwykłe | Spotify | aplikacja |
| tytuł | tytuł utworu | tekst | tak | „Ostatni deszcz” | zwykłe | Spotify | użytkownik |
| wykonawcy | jeden lub kilku wykonawców | lista tekstów | tak | „Ola Wrona” | zwykłe | Spotify | użytkownik |
| album | nazwa albumu | tekst | tak | „Okna” | zwykłe | Spotify | użytkownik |
| rok wydania | rok wydania albumu | liczba (rok) | nie | 2011 | zwykłe | Spotify | użytkownik |
| dostępny | czy da się go odsłuchać w kraju konta | tak/nie | tak | nie | zwykłe | Spotify | użytkownik (niedostępny na szaro) |

### Propozycja zamiennika (wyliczana, nie zapisywana)
Do 5 dostępnych utworów spełniających regułę z A1 i A3, wyliczonych przy wejściu na E4. Pola jak w Utworze oraz: **tryb dopasowania** (wybór: „ten sam wykonawca” / „inny wykonawca”), od którego zależy komunikat na E4.

**Licznik niedostępnych:** liczba Pozycji z utworem niedostępnym na playlistach z „możliwa edycja = tak” (A2); wyliczana, nie zapisywana.

**Powiązania:** Konto ma wiele Playlist; Playlista ma wiele Pozycji; Pozycja wskazuje jeden Utwór; Utwór może być na wielu Pozycjach.

**Usuwanie:** aplikacja nie usuwa playlist ani utworów. Zamiana to wstawienie nowego utworu na pozycje niedostępnego i usunięcie niedostępnego, w kolejności najpierw dodanie, potem usunięcie (N2, DEC-20). Po wylogowaniu lub zamknięciu karty aplikacja nie przechowuje żadnych danych konta (A10).

**Duplikaty:** jeśli ten sam niedostępny utwór stoi na kilku pozycjach **tej samej** playlisty, jest jednym wierszem na E3 i jedną zamianą, która obejmuje wszystkie te pozycje (A7, DEC-20). Ten sam utwór na **różnych** playlistach to osobne wiersze i osobne zamiany.

**Wartości zniekształcane:** identyfikatory Spotify są tekstem, nie liczbą.

## 7. Ochrona danych i bezpieczeństwo
**Poziom:** P0 (zaakceptowany 22.11.2026) — aplikacja nie ma własnej bazy i nie przechowuje danych osobowych; dane konta i playlist zostają w Spotify, a aplikacja trzyma tylko uprawnienie do konta (token dostępu) na czas sesji w przeglądarce danej osoby. To, że korzysta kilka osób (DEC-6, DEC-14), nie zmienia poziomu, bo aplikacja nie ma wspólnych danych między nimi; dochodzi informacja dla użytkowników (bramka danych) i test, że dane jednej osoby nie są widoczne dla drugiej na tym samym komputerze (N6). Do P0 dochodzą zasady dla tokenu i ostrożność przy zmianach na prawdziwych playlistach. Jeśli Faza A uzna, że potrzebny jest serwer, który widzi tokeny lub dane konta, poziom rośnie do P1 i specyfikacja wraca do właściciela.

**Dane osobowe w MVP:**
- identyfikator konta → rozpoznanie sesji → tylko aplikacja → do wylogowania lub zamknięcia karty;
- nazwa wyświetlana → pokazanie, kto jest zalogowany → użytkownik → jw.;
- kraj konta → ustalenie dostępności utworów → tylko aplikacja → jw.;
- nazwy playlist i lista utworów → główna funkcja → użytkownik → jw.

**Uprawnienia do konta Spotify:** aplikacja prosi tylko o te uprawnienia, których potrzebuje: odczyt playlist (także prywatnych i współtworzonych), zmiana playlist, odczyt i zmiana Polubionych utworów (DEC-15) oraz — dla odsłuchu (DEC-7) — odtwarzanie w przeglądarce, sterowanie odtwarzaniem i odczyt rodzaju konta (Premium). Nie prosi o historię słuchania ani o inne części biblioteki (albumy, podcasty, obserwowani wykonawcy). Dokładne nazwy uprawnień ustaliła Faza A (R8, plan 2.13).

**Uprawnienia odsłuchu (karta F07, 28.11.2026, plan D36f).** Odsłuch idzie przez Web Playback SDK, więc aplikacja prosi też o odtwarzanie w przeglądarce (`streaming`) i o sterowanie odtwarzaniem (`user-modify-playback-state`, wymagane przez polecenie „odtwórz ten utwór na tym urządzeniu”). Sesja zalogowana wcześniej ich nie ma — E4 prosi wtedy o ponowne logowanie. **Zmiana z 28.11.2026 (decyzja właściciela, plan D39f):** aplikacja prosi też o `user-read-email`, bo Web Playback SDK odrzuca token bez niego (sprawdzone na prawdziwym koncie). Uprawnienie trafia wyłącznie do tokenu dla SDK; aplikacja e-maila nie odczytuje, nie wyświetla i nie zapisuje (sekcja 6).

**Usługi zewnętrzne przetwarzające dane:**
- Spotify → konto, playlisty, zmiany playlist, odtwarzanie → do sprawdzenia w aktualnych warunkach dla deweloperów: tryb deweloperski, limit użytkowników, zasady przechowywania danych z API, wytyczne dotyczące marki i atrybucji;
- hosting strony (Faza A, DEC-6) → adresy IP odwiedzających w logach serwera → do sprawdzenia: region, warunki.

**Niezmienniki** (zaakceptowane 22.11.2026; wyjątek od N2 i N2a — 23.11.2026; nowe brzmienie N2 i N4 — DEC-20, 23.11.2026):
- N1: Aplikacja nie zmienia żadnej playlisty bez kliknięcia „Zapisz” przez użytkownika na E4 — test: na atrapie Spotify przejście E1→E2→E3→E4 z wyborem wersji, bez „Zapisz”, nie wywołuje żadnej operacji zapisu.
- N2: Jedna zamiana zmienia dokładnie te pozycje, na których stoi wybrany niedostępny utwór na tej playliście — zwykle jedną, a przy powtórzeniu wszystkie jego wystąpienia (DEC-20): niedostępny utwór znika, wybrany stoi na tych samych numerach pozycji, pozostałe utwory i ich kolejność są bez zmian — test: porównanie playlisty przed i po zamianie na atrapie, także dla pozycji pierwszej i ostatniej oraz dla playlisty z tym samym utworem dwa razy. **Wyjątek dla Polubionych utworów (A17):** wybrany utwór pojawia się na górze, bo Spotify układa je według daty polubienia; niedostępny znika, pozostałe utwory i ich kolejność bez zmian — test na atrapie Polubionych.
- N2a: Przy zamianie w Polubionych aplikacja nigdy nie usuwa niedostępnego utworu, zanim nie potwierdzi dodania wybranego (A18) — test: atrapa zwraca błąd przy dodaniu; niedostępny utwór zostaje, licznik bez zmian.
- N3: Token dostępu i dane konta trafiają wyłącznie do Spotify — test: atrapa sieci rejestruje wszystkie wywołania w trakcie głównej ścieżki; żadne nie idzie pod inny adres; token nie pojawia się w adresie strony po zalogowaniu ani w logach konsoli.
- N4: Po udanej zamianie licznik na E1 jest mniejszy dokładnie o liczbę zamienionych pozycji (zwykle 1; przy powtórzonym utworze o liczbę jego wystąpień, DEC-20), a po nieudanej — bez zmian — test na atrapie z 12 niedostępnymi pozycjami (dane startowe F00).
- N5: Aplikacja nie pokazuje „Zamień” i nie wykonuje zapisu na playliście, której użytkownik nie może edytować — test: atrapa z playlistą obserwowaną cudzą; wywołanie zapisu z pominięciem interfejsu jest blokowane przez aplikację przed wysłaniem.
- N6: Po wylogowaniu w przeglądarce nie zostaje token ani dane konta; następna osoba na tym samym komputerze nie widzi niczego z poprzedniego konta — test na atrapie: zaloguj „Użytkownik A”, wyloguj, zaloguj „Użytkownik B”; żadna playlista ani nazwa A nie jest widoczna, a pamięć przeglądarki nie zawiera danych A.

**Zasady dla agenta programującego:**
1. **Tylko dane fikcyjne.** Agent pracuje na atrapie Spotify z fikcyjnymi playlistami (jak w prototypie: 5 playlist po 25 utworów, w tym niedostępne i przypadki „bez wersji tego wykonawcy”) i z atrapą odtwarzacza. Agent nie loguje się na prawdziwe konto Spotify właściciela ani innych osób i nie dostaje ich tokenów. Adresy e-mail osób dodanych w panelu Spotify nie trafiają do repozytorium ani do rozmowy z agentem.
2. **Rozdzielone środowiska.** Środowisko deweloperskie: atrapa Spotify. Sprawdzenie na prawdziwym koncie robi właściciel sam, najpierw na kopii jednej playlisty (zadanie w sekcji 13).
3. **Sekrety poza zasięgiem agenta.** Identyfikator aplikacji Spotify i ewentualne inne wartości są w `.env` (w `.gitignore`); w repozytorium `.env.example` bez wartości. Agent nie czyta, nie wypisuje i nie zmienia `.env`.
4. **Żadnego sekretu aplikacji Spotify w kodzie przeglądarki.** Jeśli wybrany w Fazie A sposób logowania wymaga sekretu, sekret jest wyłącznie po stronie serwera, a poziom rośnie do P1.
5. **Domyślnie brak zapisu.** Każdy zapis wymaga kliknięcia „Zapisz” (N1) i sprawdzenia, że playlistę da się edytować (N5). O tożsamości decyduje sesja Spotify, nie dane z adresu URL.
6. **Bez danych osobowych i tokenu w logach,** komunikatach błędów, adresach URL i nazwach plików.
7. **Prawdziwe dane nie trafiają do rozmowy z agentem.** Właściciel nie wkleja zrzutów ekranu swoich playlist ani tokenów; błąd opisuje słowami albo odtwarza na atrapie.
8. **Nic prawdziwego w repozytorium.** Żadnych eksportów playlist ani kluczy w commitach.
9. **Minimalizacja.** Aplikacja prosi tylko o uprawnienia z sekcji 7 i nie pobiera danych konta spoza modelu z sekcji 6.
10. **Bezpieczne wartości domyślne.** Zapis tylko po działaniu człowieka. Testy automatyczne nie łączą się z prawdziwym Spotify. Brak analityki i skryptów firm trzecich.

**Funkcje z modelem AI:** nie dotyczy, bo MVP nie wywołuje modelu AI.

**Ograniczenia:** token w przeglądarce widzi każdy, kto ma dostęp do tego komputera i otwartej karty. Aplikacja nie chroni przed zmianami, które użytkownik sam zatwierdzi; błędny wybór wersji cofa się w Spotify (cofanie w aplikacji jest w „Później”). Dopasowanie po tytule może pokazać inny utwór o tym samym tytule (R5).

**Lista kontrolna weryfikacji (przy każdej karcie):**
- każde kryterium akceptacji karty z dowodem: spełnione, niespełnione albo nie da się sprawdzić;
- niezmienniki N1–N6 i N2a nadal prawdziwe, ich testy przechodzą;
- żaden oczekiwany wynik testu nie zmienił się bez uzasadnienia w karcie lub decyzji;
- brak kluczy, tokenów i prawdziwych danych w zmienionych plikach i w commicie;
- brak sekretu aplikacji Spotify w kodzie przeglądarki;
- testy używają atrapy Spotify, nie prawdziwego serwisu;
- brak tokenu i danych konta w logach, komunikatach błędów i adresie strony;
- aplikacja prosi tylko o uprawnienia z sekcji 7;
- zgodność z design.md i sekcją 9;
- brak zmian poza zakresem karty;
- wnioski z sesji zgodne z kodem i bez danych osobowych.

**Bramka prawdziwych danych** (zanim aplikacja zmieni pierwszą prawdziwą playlistę) — **odhaczona 28.11.2026** za zgodą właściciela:
- [x] aplikacja w Spotify zarejestrowana przez właściciela; adresy powrotu po logowaniu ustawione tylko na własną domenę i adres lokalny; — 28.11.2026, właściciel: w panelu tylko adres lokalny `127.0.0.1` i adres publiczny Railway;
- [x] uprawnienia, o które prosi aplikacja, zgodne z sekcją 7; — 28.11.2026, sprawdzone w `src/spotify/logowanie.js` (10 uprawnień, w tym `user-read-email` wyłącznie dla odtwarzacza, plan D39f);
- [x] testy N1–N6 i N2a przechodzą na atrapie; — 28.11.2026, `npm test` u właściciela;
- [x] pierwsza zamiana na prawdziwym koncie wykonana na kopii jednej playlisty; wynik zgodny z N2 i N4; — 28.11.2026, właściciel (F06-KA6);
- [x] warunki Spotify dla deweloperów i hostingu sprawdzone (tryb deweloperski, liczba użytkowników, przechowywanie danych); — 28.11.2026: Spotify wg planu 2.12; hosting Railway — logi HTTP z adresem IP i przeglądarką odwiedzających, bez parametrów adresu, 90 dni, w regionie US West, bez możliwości wyłączenia; właściciel akceptuje (plan D47f);
- [x] przed udostępnieniem innym osobom (DEC-6): w aplikacji krótka informacja, jakie dane aplikacja odczytuje, że niczego nie przechowuje i że zmienia playlisty tylko po kliknięciu „Zapisz”; test N6 przechodzi; — 28.11.2026, karta F08 (F08-KA4);
- [x] lista osób z dostępem prowadzona tylko w panelu Spotify, poza repozytorium. — 28.11.2026, w repozytorium brak adresów e-mail.

## 8. Założenia techniczne
**Kierunek (potwierdzony, DEC-11):** frontend-first — aplikacja działa w przeglądarce, bez własnej bazy na serwerze, łączy się bezpośrednio ze Spotify i jest opublikowana jako strona statyczna (np. GitHub + Vercel na darmowych planach). Uzasadnienie: dane każdej osoby należą do niej i są już przechowywane w Spotify, a osoby nie współdzielą żadnych danych, więc własna baza nie jest potrzebna także przy kilku użytkownikach (DEC-6).

**Usługi:** Spotify (logowanie, odczyt i zmiana playlist, wyszukiwanie utworów); hosting statyczny.
**Urządzenia i przeglądarki:** komputer, aktualne wersje Chrome, Edge, Firefox, Safari. Telefon — Później.
**Język interfejsu:** polski (A9).
**Narzędzie agenta programującego:** Claude Code (DEC-4); `CLAUDE.md` zawiera `@AGENTS.md`.
**Uruchomienie:** lokalnie podczas budowy; publikacja w internecie w F08 (DEC-6).
**Czego nie budujemy sami:** logowania i odtwarzania (zapewnia Spotify; odtwarzanie w przeglądarce tylko dla kont Premium, DEC-7).

**Decyzje dla Fazy A** (sprawdzić w aktualnej dokumentacji Spotify i podać źródło; najlepiej zacząć od krótkiej próby na koncie testowym właściciela, bo od tego zależy całe MVP — R1):
1. Sposób logowania odpowiedni dla aplikacji w przeglądarce bez sekretu; gdzie i jak długo trzymać token; co przy wygaśnięciu tokenu.
2. Jak wiarygodnie ustalić, że utwór na playliście jest niedostępny dla kraju konta (szary w aplikacji Spotify). Według przewodnika migracji z lutego 2026 z obiektu utworu w trybie deweloperskim usunięto pola z listą krajów dostępności i z informacją o podmienionej wersji; przewodnik nie mówi nic o polu „czy da się odtworzyć”. **To najważniejsze pytanie Fazy A** (R1).
3. Jak wyszukać wersje o tym samym tytule i wykonawcy oraz z samym tytułem. Według przewodnika migracji wyszukiwanie daje najwyżej 10 wyników na stronę (domyślnie 5); trzeba ustalić, ile stron potrzeba, żeby zebrać 5 dostępnych wersji, i jak to wpływa na limit zapytań (R4).
4. Jak wykonać zamianę na tej samej pozycji jako jedną operację i jak wykryć, że playlista zmieniła się od wczytania (A5).
5. Limity zapytań i czas wczytania kilkudziesięciu playlist po kilkaset utworów; strategia wczytywania z wskaźnikiem postępu (A6). Od lipca 2026 limit zapytań w trybie deweloperskim liczy się dla całego konta dewelopera, czyli wspólnie dla wszystkich użytkowników aplikacji (R4).
6. Tryb deweloperski Spotify: według ogłoszenia z 6.02.2026 najwyżej 5 osób na aplikację, konto Premium właściciela aplikacji wymagane (bez niego aplikacja przestaje działać), ograniczony zestaw dostępnych funkcji API. Faza A potwierdza to w aktualnej dokumentacji; aplikacja jest jedna, dla najwyżej 5 osób (DEC-14, R7).
7. Odtwarzanie w przeglądarce (DEC-7): wymagania (Premium, uprawnienia, w tym czy potrzebny jest e-mail), obsługiwane przeglądarki, czy odtwarzanie przerywa muzykę grającą na innym urządzeniu użytkownika, jak pokazać stan „Odtwarzanie…” (R8).
8. Sposób uruchomienia lokalnego, adresy powrotu po logowaniu dopuszczane przez Spotify (lokalny i publiczny), wybór hostingu i to, czy jakikolwiek element serwerowy jest potrzebny (jeśli tak → P1, powrót do specyfikacji).
9. Atrapa Spotify do testów: zestaw fikcyjnych danych odwzorowujący prototyp (sekcja 13, F00).
10. Budżet czasu: Faza A mieści się w około 45 minutach; jeśli sprawdzenie R1 pokaże, że któryś element głównej ścieżki nie jest możliwy, agent zatrzymuje się i nie tworzy pełnego planu. Jeśli R8 pokaże, że odsłuch w przeglądarce nie jest możliwy, F07 wraca do właściciela z wariantami.
11. Polubione utwory (DEC-15): odczyt, dodawanie i usuwanie w trybie deweloperskim. Według przewodnika migracji z lutego 2026 osobne funkcje zapisu i usuwania polubionych zastąpiono ogólnymi funkcjami biblioteki; odczyt polubionych nie jest wymieniony jako usunięty — do potwierdzenia na liście dostępnych funkcji. Sprawdzić też, czy da się zachować datę polubienia (A17).

## 9. Wymagania ogólne
- Wygląd zgodny z `design.md` (DEC-9): ciemny motyw, zielony akcent tylko dla jednego głównego działania na ekranie („Zapisz”, play), pigułkowe przyciski, krój Inter zamiast krojów Spotify, wiersz utworu 56 px, ładowanie jako szkielet z pulsowaniem zamiast kręcącego się kółka, toast na dole ekranu. Tylko tryb ciemny (A15). Prototyp v4 jest wzorem układu ekranów i komunikatów, `design.md` — kolorów, typografii i komponentów.
- Dostępność: kontrast WCAG AA, tekst co najmniej 16 px (14 px tylko dla drugorzędnych metadanych: album, rok, dopiski — DEC-18), elementy klikalne co najmniej 44×44 px, obsługa klawiaturą (wybór wiersza Enterem, widoczny fokus — jak w prototypie). Niedostępny utwór rozpoznawalny nie tylko kolorem (przyciemnienie + przycisk „Zamień” albo etykieta).
- Aplikacja nie udaje oficjalnego produktu Spotify; atrybucja i link do Spotify przy treściach ze Spotify według aktualnych wytycznych Spotify dla deweloperów (`design.md`, sekcja 11; sprawdzone w Fazie A — `docs/plan.md`, 2.12). Logo Spotify w stopce ekranów z metadanymi ma kryterium w F03 (zgoda właściciela 25.11.2026, `docs/plan.md` sekcja 10, P4). **Zmiana z 28.11.2026 (decyzja właściciela, plan D37f):** link „PLAY ON SPOTIFY” przy każdej wersji na E4 usunięty — atrybucją E4 jest logo w stopce. To świadome odstępstwo od zdania wyżej („link do Spotify przy treściach ze Spotify”) i od wytycznych Spotify sprawdzonych w Fazie A (plan 2.12), przyjęte z ryzykiem przy ewentualnej weryfikacji aplikacji przez Spotify. Wraz z linkiem znika jedyny angielski napis, więc wyjątek od A9 nie jest już potrzebny. Nazwa „Spotify tools” zostaje świadomie, z przyjętym ryzykiem (DEC-12, R9, potwierdzone przez właściciela 25.11.2026); na E0 dopisek „Nieoficjalne narzędzie, niezwiązane ze Spotify” (A16).
- Ścieżka nawigacji na górze każdego ekranu, przyklejona przy przewijaniu; każdy poziom poza bieżącym klikalny (W2).
- Komunikaty błędów po polsku, zrozumiałe, bez kodów technicznych; komunikat sukcesu tylko po potwierdzeniu zapisu przez Spotify.
- Brak połączenia z internetem: komunikat „Brak połączenia ze Spotify. Sprawdź internet i spróbuj ponownie.” z przyciskiem „Spróbuj ponownie”; nic nie jest zapisywane.
- Wąski ekran: układ się nie psuje (jak w prototypie), ale wersja na telefon nie jest celem MVP.
- Zmiany w `design.md` zaakceptowane przez właściciela 23.11.2026 (DEC-18) i wprowadzone w `design.md` 1.1 (sekcje 2, 3, 6 i nowa sekcja 13):
  1. **Niedostępny utwór:** `design.md` przewiduje `opacity: 0.4` dla całego wiersza. Szary tekst przy 40% krycia na `#121212` prawdopodobnie nie spełnia kontrastu WCAG AA, a w tej aplikacji niedostępne utwory są główną treścią. Propozycja: tytuł i metadane w `text-secondary` (#b3b3b3), przycisk „Zamień” w pełnym kolorze, etykieta „Niedostępny” w `text-negative`.
  2. **Rozmiar tekstu:** `design.md` używa 14 px dla tytułów utworów, przycisków i podpisów oraz 12 px dla metadanych, a wymaganie dostępności to co najmniej 16 px. Propozycja: tekst w wierszach i przyciskach 16 px; 14 px tylko dla metadanych drugorzędnych — przyjęte.
  3. **Brakujące elementy:** ścieżka nawigacji (W2), licznik na przycisku „Utwory niedostępne”, komunikat ostrzegawczy na E4 („Nie znaleźliśmy innych wersji tego wykonawcy…”), wskaźnik postępu wczytywania na E1, ekran logowania E0, komunikat błędu zapisu, stan „sesja wygasła”, informacja „Odsłuch wymaga konta Premium”.
  4. **Akcent zielony:** `design.md` sam radzi nie używać odcienia identycznego z logo Spotify (np. `#1fdf64`) — do wyboru przy F00.

## 10. Funkcje
| ID | Funkcja | Priorytet | Złożoność → poziom | Zależy od | Karta |
|---|---|---|---|---|---|
| F00 | Fundament i zabezpieczenia | MVP-1 | wysoka → Wysoki | — | docs/funkcje/F00-fundament.md |
| F01 | Logowanie i wylogowanie przez Spotify | MVP-1 | wysoka → Wysoki | F00 | docs/funkcje/F01-logowanie-spotify.md |
| F02 | Playlisty i licznik niedostępnych | MVP-1 | wysoka → Wysoki | F01 | docs/funkcje/F02-playlisty-licznik.md |
| F03 | Playlista i lista utworów niedostępnych (E2, E3) | MVP-1 | średnia → Średni | F02 | docs/funkcje/F03-playlista-i-niedostepne.md |
| F04 | Lista utworów niedostępnych | usunięta — scalona z F03 (DEC-5) | — | — | — |
| F05 | Wyszukiwanie zamienników | MVP-1 | wysoka → Wysoki | F03 | docs/funkcje/F05-zamienniki.md |
| F06 | Zapis zamiany na playliście | MVP-1 | wysoka → Wysoki | F05 | docs/funkcje/F06-zapis-zamiany.md |
| F07 | Odsłuch w aplikacji przed wyborem | MVP-2 (DEC-7) | wysoka → Wysoki | F05 | docs/funkcje/F07-odsluch.md |
| F08 | Publikacja i dostęp dla kilku osób | MVP-2 (DEC-6) | średnia → Średni | F06 | docs/funkcje/F08-publikacja.md |
| F09 | Polubione utwory | MVP-2 (DEC-15) | wysoka → Wysoki | F06 | docs/funkcje/F09-polubione.md |

Uzasadnienia złożoności:
- F00 — atrapa Spotify, blokady sekretów i dane startowe, od których zależą wszystkie testy.
- F01 — logowanie i pierwsze połączenie z zewnętrzną usługą; obsługa tokenu.
- F02 — pierwszy odczyt z API w pełnej skali: stronicowanie, limity zapytań, wykrywanie dostępności, wiele przypadków brzegowych.
- F03 — dwa ekrany z danych wczytanych w F02, bez nowego połączenia i bez zapisu; po scaleniu nadal 7 kryteriów akceptacji i jedna encja (Pozycja na playliście).
- F05 — nowe zapytania do Spotify i reguła dopasowania z trybem awaryjnym; wiele przypadków brzegowych.
- F06 — pierwszy zapis do prawdziwych danych użytkownika w zewnętrznej usłudze; pozycja, zmiana playlisty w międzyczasie, błędy.
- F07 — nowe połączenie ze Spotify (odtwarzacz w przeglądarce), dodatkowe uprawnienia i zależność od rodzaju konta; wiele stanów (brak Premium, błąd, inne urządzenie).
- F09 — nowe źródło danych i inny sposób zapisu w Spotify (biblioteka zamiast playlisty), wyjątek od N2 i kolejność operacji chroniąca przed utratą utworu (N2a).
- F08 — konfiguracja hostingu i adresów powrotu w Spotify oraz informacja dla użytkowników, bez nowej logiki danych; reguła „dane jednej osoby niewidoczne dla drugiej” wynika z N6 sprawdzanego już w F01.

Pełne karty z kryteriami akceptacji, przypadkami brzegowymi i listą „Do przeczytania” są w `docs/funkcje/` (ścieżki w tabeli powyżej). Karty są źródłem prawdy dla kryteriów akceptacji; specyfikacja ich nie powtarza.

## 11. Decyzje i założenia
- DEC-1 · 22.11.2026: Zamiennik można wybrać także z poziomu playlisty (przycisk „Zamień” przy niedostępnym utworze na E2), a po zapisie użytkownik wraca na tę playlistę — uzasadnienie (notatki): edycja będzie możliwa, gdy użytkownik dostrzeże ją z poziomu playlisty, a nie tylko z listy utworów niedostępnych — źródło: W1. Zmienia brief (Ekran 2 bez akcji).
- DEC-2 · 22.11.2026: Ścieżka nawigacji na każdym ekranie — uzasadnienie (notatki): daje użytkownikowi łatwość powrotu do dowolnego formularza — źródło: W2.
- DEC-3 · 22.11.2026: W MVP aplikacja działa na prawdziwym koncie Spotify (logowanie, odczyt, zapis) — źródło: brief („Poza prototypem”) i definicja MVP z promptu; bez tego użytkownik nie przejdzie głównej ścieżki.
- DEC-4 · 22.11.2026: Czas na pierwszą wersję: około 4 godziny; agent programujący: Claude Code — źródło: odpowiedź właściciela na Q1.
- DEC-5 · 22.11.2026: Zakres dopasowany do czasu: F04 scalona z F03; weryfikacja Fazy C tylko dla F06 i całego MVP — źródło: DEC-4 i zasada „najmniejsze MVP w czasie, który właściciel ma”. Odrzucony wariant: MVP tylko do odczytu, bez zapisu zamiany — nie sprawdza założenia z briefu (licznik −1, nowy utwór na miejscu); zostaje jako plan awaryjny (R6). Część o odsłuchu i publikacji zmieniona przez DEC-6 i DEC-7.
- DEC-6 · 22.11.2026: Z aplikacji korzysta kilka osób, każda na swoim koncie Spotify; aplikacja jest publikowana w internecie (F08, MVP-2) — źródło: odpowiedź właściciela na Q2. Zmienia DEC-5 (uruchomienie tylko lokalne).
- DEC-7 · 22.11.2026: Odsłuch bezpośrednio w aplikacji (F07, MVP-2); konto Premium jest akceptowanym wymaganiem — źródło: odpowiedź właściciela na Q3. Odrzucone: link „Otwórz w Spotify” zamiast odsłuchu, odsłuch Później. Zmienia DEC-5 (odsłuch Później).
- DEC-8 · 22.11.2026: Zamiennik nie musi być nowszy od niedostępnego utworu; wystarczy pokazać wersje od najnowszej — źródło: odpowiedź właściciela na Q4. Potwierdza A1.
- DEC-9 · 22.11.2026: Wygląd aplikacji opisuje `design.md` dodany przez właściciela — źródło: odpowiedź właściciela na Q6.
- DEC-10 · 22.11.2026: Czas na pierwszą wersję wydłużony do około 5,5 godziny; w zakresie są F07 i F08 — źródło: odpowiedź właściciela na Q12 (wariant a). Zmienia DEC-4 (4 godziny); zmienione przez DEC-17.
- DEC-11 · 22.11.2026: Kierunek frontend-first: strona w przeglądarce, bez własnej bazy, publikacja np. na Vercel — źródło: odpowiedź właściciela na Q5.
- DEC-12 · 22.11.2026: Nazwa „Spotify tools” zostaje — źródło: odpowiedź właściciela na Q10. Właściciel przyjmuje ryzyko R9.
- DEC-13 · 22.11.2026: Z aplikacji ma korzystać właściciel i 10 znajomych — źródło: odpowiedź właściciela na Q11. Przekracza limit 5 osób w trybie deweloperskim Spotify (R7); sposób rozwiązania — DEC-14.
- DEC-14 · 22.11.2026: Z aplikacji korzysta najwyżej 5 osób: właściciel i 4 znajomych; pozostali znajomi — Później — źródło: odpowiedź właściciela na Q13 (wariant a). Odrzucone: (b) osobna aplikacja Spotify dla każdego znajomego, (c) wniosek o szerszy dostęp, podział znajomych na kilka aplikacji. Zmienia DEC-13 (11 osób).
- DEC-15 · 22.11.2026: „Polubione utwory” są sprawdzane i porządkowane jak playlista (F09, MVP-2) — źródło: odpowiedź właściciela na Q8.
- DEC-16 · 22.11.2026: Prototyp testowały 2 osoby — źródło: odpowiedź właściciela na Q7. Wynik założenia o użyteczności z briefu pozostaje nieznany (R3).
- DEC-17 · 23.11.2026: Czas na pierwszą wersję wydłużony do około 6 godzin; w zakresie są wszystkie karty, łącznie z F09 — źródło: odpowiedź właściciela na Q14 (wariant a). Odrzucone: (b) F08 w następnej sesji, (c) F09 w następnej sesji. Zmienia DEC-10 (5,5 godziny).
- DEC-18 · 23.11.2026: Zmiany w `design.md` dla Spotify tools: (1) niedostępny utwór bez przyciemnienia `opacity: 0.4` — szary tekst `#b3b3b3`, etykieta „Niedostępny”, przycisk „Zamień” w pełnym kolorze; (2) tekst w wierszach, przyciskach i nawigacji co najmniej 16 px, 14 px tylko dla drugorzędnych metadanych; (3) opis wyglądu ścieżki nawigacji, licznika, komunikatów w treści, postępu wczytywania, E0, błędu zapisu, wygaśnięcia sesji i informacji o Premium (`design.md`, sekcja 13); (4) własny odcień zieleni, inny niż w logo Spotify, wybierany w F00 — źródło: akceptacja propozycji z sekcji 9 przez właściciela. Ogranicza R9. Punkt (4) wycofany przez DEC-21.
- DEC-19 · 23.11.2026: Dane startowe atrapy w F00: 5 playlist z prototypu v4 z 11 niedostępnymi pozycjami jak w prototypie, powtórzony niedostępny utwór na Podróżach (pozycje 15 i 25), plik lokalny na Skupieniu, szósta playlista cudza bez odczytu utworów, Polubione utwory z 2 niedostępnymi; licznik 12 na playlistach, 14 po F09 — źródło: akceptacja właściciela. Poprawia wcześniejszą liczbę 13, która nie zgadzała się z prototypem (11).
- DEC-20 · 23.11.2026: Zamiana obejmuje wszystkie wystąpienia tego samego niedostępnego utworu na tej samej playliście; jedno kliknięcie „Zamień” wstawia wybraną wersję na każdą z tych pozycji — źródło: odpowiedź właściciela na pytanie P1 z Fazy A (wariant a). Powód: Spotify usuwa utwór z playlisty tylko po adresie, nie po numerze pozycji, więc usunięcie jednego z dwóch identycznych utworów nie jest możliwe (`docs/plan.md`, 2.4). Zmienia A7, N2, N4, F03-KA4 i F06-KA1. Odrzucone: (b) trzeci krok przywracający usunięty utwór — ryzyko utraty drugiego wystąpienia; (c) powtórzone utwory poza zakresem MVP.
- DEC-21 · 28.11.2026: Akcent aplikacji to zieleń z logo Spotify — `--color-accent: #1ed760`, `--color-accent-hover: #1db954` (`src/style/zmienne.css`); dotyczy wszystkich zielonych elementów, w tym przycisków i selektora wersji na E4 „Wybierz zamiennik” — źródło: decyzja właściciela (miętowy odcień mu się nie podobał). Wycofuje DEC-18 punkt 4 (własny odcień, inny niż w logo) i zastępuje miętowy `#3fe0b0` / `#2ec79a` wybrany 25.11.2026. Kontrast czarnego tekstu 10,9:1 i 8,1:1, czyli powyżej wymaganych 4,5:1. Podnosi R9: odrębność od Spotify trzyma się teraz tylko na własnej nazwie i własnym logo (`design.md`, sekcja 11) — do sprawdzenia przy publikacji (F08).
- DEC-22 · 28.11.2026: Kafelek playlisty na E1 pokazuje okładkę ze Spotify (pole `images` z `GET /me/playlists`), kwadrat 1:1, bez przycinania i bez nakładek — źródło: decyzja właściciela (szary kwadrat z nutką zamiast grafiki). Uzupełnia karcie F02 punkt 2 i dokłada F02-KA6; `design.md` sekcja 6 przewidywała okładkę od początku, kod jej nie pobierał. Bez nowego zapytania i bez nowego uprawnienia — `GET /me/playlists` idzie bez parametru `fields`, więc `images` już przychodzi. Playlista bez okładki zachowuje zastępczy znak. Dane startowe atrapy zostają bez okładek (decyzja właściciela z 28.11.2026): prawdziwe grafiki widać dopiero na prawdziwym koncie, a atrapa nie sięga do sieci (N3, karta F00 punkt 5).
- DEC-23 · 28.11.2026: Kafelek playlisty na E1 pokazuje pod liczbą utworów liczbę jej niedostępnych utworów, gdy jest ich co najmniej jeden — źródło: decyzja właściciela. Uzupełnia karcie F02 punkt 2 i dokłada F02-KA7. Liczba jest wyliczana tą samą funkcją, co licznik na pasku akcji (`niedostepnePozycje` w `src/spotify/dostepnosc.js`), więc reguła z A2 i A8 ma jedno miejsce i kafelki zawsze sumują się do licznika. Playlista bez niedostępnych utworów nie pokazuje tego wiersza; playlista, której nie udało się wczytać, też nie, bo liczby nie znamy. Wiersz jest w kolorze etykiety „Niedostępny” (`design.md` sekcja 6), ale o znaczeniu mówi sama treść — informacja nie zależy od koloru (sekcja 9).

Założenia (moje ustalenia, zaakceptowane przez właściciela 22.11.2026):
- A1: Zamienników jest najwyżej 5, tylko dostępne w kraju konta, w kolejności od najnowszego roku wydania (jak w prototypie); żaden nie jest zaznaczony domyślnie. Kolejność potwierdzona w DEC-8; brak domyślnego zaznaczenia zaakceptowany przez właściciela 23.11.2026.
- A2: Licznik, E3 i przycisk „Zamień” obejmują tylko playlisty, które użytkownik może edytować (własne — prywatne i publiczne — oraz współtworzone). Playlisty obserwowane, których użytkownik nie może edytować, nie pokazują się na E1: według przewodnika migracji Spotify z lutego 2026 ich utworów nie da się w trybie deweloperskim w ogóle odczytać, więc nie da się ich sprawdzić, a E2 dla nich się nie otwiera. Decyzja właściciela z 25.11.2026 (`docs/plan.md` 2.16) zastępuje wersję A2 z kafelkiem bez liczby utworów i dopiskiem „Playlista innej osoby — nie można jej sprawdzić”; ta z kolei zastąpiła najwcześniejszą wersję (szare utwory bez „Zamień”).
- A3: Tytuły porównujemy bez wielkości liter i bez dopisków po „ - ” i w nawiasach (np. „Remastered 2011”, „Live”, „Radio Edit”). Wykonawcę uznajemy za tego samego, jeśli pierwszy wykonawca się zgadza.
- A4: Przy błędzie zapisu: komunikat, wybór zostaje, playlista bez zmian, brak automatycznego ponowienia; komunikat „Zapisano” tylko po potwierdzeniu przez Spotify.
- A5: Przed zapisem aplikacja sprawdza, czy playlista nie zmieniła się od wczytania; jeśli tak — nie zapisuje i wczytuje ją ponownie.
- A6: Wszystkie playlisty są wczytywane po zalogowaniu, ze wskaźnikiem postępu; przycisk „Odśwież” na E1 wczytuje je ponownie.
- A7: Ten sam niedostępny utwór stojący kilka razy na **tej samej** playliście to jeden wiersz na E3, z dopiskiem „2 wystąpienia (pozycje 15 i 25)”, i jedna zamiana, która wstawia wybraną wersję na wszystkie te pozycje (DEC-20). Ten sam utwór na **różnych** playlistach to osobne wiersze i osobne zamiany („Zamień wszędzie” — Później).
- A8: Pliki lokalne i odcinki podcastów są pomijane: nie liczą się do licznika i nie mają „Zamień”.
- A9: Interfejs tylko po polsku.
- A10: Aplikacja nie przechowuje danych konta po wylogowaniu lub zamknięciu karty; przy kolejnej wizycie wczytuje wszystko ze Spotify.
- A11: Po zamianie nowy utwór jest dodany z bieżącą datą dodania (tak działa Spotify); aplikacja nie próbuje zachować starej daty.
- A12: Wartości z prototypu (teksty komunikatów, układ ekranów) są wzorem dla MVP, kod prototypu nie jest bazą.
- A13: Na E4 przy każdej wersji jest wyraźnie widoczny album i rok, także dla osób bez Premium, które nie mogą odsłuchać wersji.
- A14: Bez konta Premium aplikacja działa w całości poza odsłuchem: przyciski ▶ nieaktywne i informacja „Odsłuch w aplikacji wymaga konta Spotify Premium.”
- A15: Aplikacja ma tylko tryb ciemny (`design.md`, „Znane luki”); prototyp miał też jasny — rezygnujemy z niego.
- A16: Na E0 i w stopce jest dopisek „Nieoficjalne narzędzie, niezwiązane ze Spotify” (ogranicza R9).

Założenia dla Polubionych utworów (dodane po DEC-15, zaakceptowane przez właściciela 23.11.2026):
- A17: W Polubionych utworach nowa wersja pojawia się na górze listy (z dzisiejszą datą polubienia), a nie na miejscu niedostępnej, bo tak Spotify układa Polubione. Na E4 przed zapisem jest informacja: „W Polubionych utworach nowa wersja pojawi się na górze listy.” Jeśli Faza A pokaże, że da się zachować pierwotną datę, aplikacja to robi.
- A18: Zamiana w Polubionych to dwa kroki: najpierw dodanie wybranej wersji, potem usunięcie niedostępnej. Gdy drugi krok się nie uda, użytkownik widzi „Nowa wersja została dodana, ale nie udało się usunąć starej. Spróbuj ponownie.”, a przycisk ponowienia usuwa tylko starą wersję.
- A19: Jeśli wybrana wersja już jest w Polubionych, aplikacja tylko usuwa niedostępną i informuje: „Ta wersja była już w Polubionych — usunięto tylko niedostępną.”

## 12. Pytania otwarte i ryzyka
- Q1: Ile czasu masz na pierwszą wersję i którego narzędzia używasz? — **rozstrzygnięte 22.11.2026: około 4 godziny, Claude Code (DEC-4).**
- Q2: Kto będzie używał aplikacji? — **rozstrzygnięte 22.11.2026: kilka osób (DEC-6).**
- Q3: Jaki wariant odsłuchu? — **rozstrzygnięte 22.11.2026: odsłuch w aplikacji, Premium akceptowane (DEC-7).**
- Q4: Czy zamiennik musi być nowszy? — **rozstrzygnięte 22.11.2026: nie, wystarczy kolejność od najnowszej (DEC-8).**
- Q5: Czy potwierdzasz kierunek frontend-first? — **rozstrzygnięte 22.11.2026: tak (DEC-11).**
- Q6: Czy istnieje `DESIGN.md`? — **rozstrzygnięte 22.11.2026: właściciel dodał `design.md` (DEC-9).** Zmiany w tym pliku zaakceptowane 23.11.2026 (DEC-18, sekcja 9).
- Q7: Ilu testerów było łącznie? — **rozstrzygnięte 22.11.2026: 2 osoby (DEC-16).** Wynik założenia o użyteczności nieznany — ryzyko R3.
- Q8: Czy „Polubione utwory” mają być sprawdzane tak jak playlisty? — **rozstrzygnięte 22.11.2026: tak (DEC-15).**
- Q9: Czy pokazywać niedostępne utwory na cudzych playlistach obserwowanych? — **rozstrzygnięte przez ograniczenie Spotify: nie da się ich odczytać (A2).**
- Q10: Czy zmieniasz nazwę „Spotify tools”? — **rozstrzygnięte 22.11.2026: nazwa zostaje (DEC-12, R9).**
- Q11: Ile osób ma korzystać z aplikacji? — **rozstrzygnięte 22.11.2026: właściciel i 10 znajomych (DEC-13), ograniczone do 5 osób (DEC-14).**
- Q12: Jaki wariant czasu? — **rozstrzygnięte 22.11.2026: około 5,5 godziny, wszystko wchodzi (DEC-10); zmienione przez DEC-17 (6 godzin).**
- Q13: Jak zmieścić 11 osób przy limicie 5? — **rozstrzygnięte 22.11.2026: wariant (a), najwyżej 5 osób (DEC-14).** Rozważane warianty: (a) **MVP dla 5 osób** (Ty i 4 znajomych), pozostali Później — zgodne z zasadami, bez dodatkowej pracy; reszta czeka, aż Spotify zmieni zasady albo projekt dostanie szerszy dostęp; (b) **każdy znajomy rejestruje własną aplikację w Spotify** i wpisuje jej identyfikator przy pierwszym logowaniu — działa dla wszystkich, ale każdy znajomy potrzebuje konta Premium i konta dewelopera, a F08 rośnie o około 30 minut i staje się kartą o wysokiej złożoności; (c) **wniosek o szerszy dostęp w Spotify** — według wypowiedzi w społeczności deweloperów Spotify wymagania są przeznaczone dla dużych firm, więc w praktyce nieosiągalne dla projektu znajomych (do sprawdzenia). Kilka aplikacji z podziałem znajomych po 5 osób technicznie jest możliwe (od lipca 2026 do 25 aplikacji na konto dewelopera), ale tego nie rekomenduję: może być sprzeczne z zasadami trybu deweloperskiego (projekty osobiste, do nauki), a limit zapytań i tak jest wspólny. Rekomendacja była: (a).
- Q14: Z kartą F09 plan to około 5 h 50 min — **rozstrzygnięte 23.11.2026: wariant (a), około 6 godzin, wszystko wchodzi (DEC-17).** Rozważane warianty: (a) wydłużasz czas do około 6 godzin — wszystko wchodzi; (b) zostajesz przy 5,5 h — F08 (publikacja) przechodzi do następnej sesji, a znajomi dostają aplikację później; (c) zostajesz przy 5,5 h — F09 przechodzi do następnej sesji. Rekomendacja była: (a), bo zapas na nieprzewidziane problemy z API Spotify i tak jest mały (R6).

- R1: Całe MVP zależy od możliwości API Spotify w trybie deweloperskim, mocno ograniczonym w 2026 roku. Według przewodnika migracji nadal są dostępne: odczyt własnych playlist i ich utworów, wyszukiwanie, odczyt pojedynczego utworu, dodawanie, usuwanie i zmiana kolejności utworów na playliście. Usunięto jednak pola z listą krajów dostępności i z informacją o podmienionej wersji utworu, a o polu „czy da się odtworzyć” przewodnik milczy. Skutek: jeśli nie da się wiarygodnie wykryć niedostępnego utworu, główna ścieżka nie działa. Co robimy: Faza A zaczyna od sprawdzenia punktów 1–4 i 6 z sekcji 8 na koncie właściciela, przed F00; wynik może zmienić zakres.
- R2: Aplikacja zmienia prawdziwe playlisty. Skutek: błąd może zepsuć kolejność albo usunąć utwór. Co ogranicza: N1, N2, N5, A5, testy na atrapie, pierwsza zamiana na kopii playlisty (bramka danych).
- R3: Prototyp sprawdziły 2 osoby (DEC-16), bez wyniku dla założenia o użyteczności. Skutek: przepływ może być niejasny dla innych. Co robimy: krótki test działającego MVP na koncie właściciela przed udostępnieniem innym.
- R4: Skala (kilkadziesiąt playlist po kilkaset utworów na osobę), wyszukiwanie po 10 wyników na stronę i limit zapytań wspólny dla całego konta dewelopera, czyli dla wszystkich użytkowników razem. Skutek: długie wczytywanie E1, a przy kilku osobach naraz — odmowy Spotify. Co ogranicza: A6, F02-KA4, wczytywanie tylko tego, co potrzebne; Faza A szacuje liczbę zapytań na jedno pełne sprawdzenie.
- R5: Dopasowanie po tytule, zwłaszcza w trybie bez wykonawcy, może pokazać inny utwór o tym samym tytule. Skutek: zła zamiana; osoby bez Premium nie mogą odsłuchać wersji. Co ogranicza: odsłuch w aplikacji (F07), wykonawca, album i rok widoczne przy każdej wersji (A13), komunikat o innych wykonawcach, zapis tylko po decyzji użytkownika; zła zamiana cofa się w Spotify.
- R6: Plan (około 5 h 50 min z F09) mieści się w 6 godzinach (DEC-17) z zapasem tylko około 10 minut na Fazę A, 8 kart i weryfikację, zwłaszcza przy pierwszym kontakcie z API Spotify. Skutek: część kart może przejść do następnej sesji, a F00–F05 dostaną tylko testy automatyczne bez osobnej weryfikacji Fazy C. Co robimy: kolejność kart z punktami kontrolnymi po F02, F05 i F06; F09, F07 i F08 jako MVP-2 na końcu; F06 zawsze z weryfikacją Fazy C przed pierwszą zamianą na prawdziwej playliście; jeśli czas się skończy przed F06, nie zapisujemy na skróty — F06 przechodzi do następnej sesji.
- R7: Od 2026 roku tryb deweloperski Spotify dopuszcza najwyżej 5 osób na aplikację, wymaga ręcznego dodania każdej osoby i konta Premium właściciela aplikacji; jeśli Premium wygaśnie, aplikacja przestaje działać dla wszystkich. Skutek: w MVP mieści się właściciel i 4 znajomych (DEC-14); pozostali czekają. Co robimy: jedna aplikacja dla 5 osób; Premium właściciela utrzymywane przez cały czas korzystania z aplikacji.
- R8: Odtwarzanie w przeglądarce może wymagać dodatkowych uprawnień (także dostępu do e-maila), działać tylko w części przeglądarek i przejmować odtwarzanie z innego urządzenia użytkownika. Skutek: F07 może okazać się droższa niż szacunek albo niemożliwa w tym kierunku. Co robimy: Faza A sprawdza to przed F00 (sekcja 8, punkt 7); jeśli odsłuch nie jest możliwy, F07 wraca do Ciebie z wariantami, a reszta MVP działa bez niego.
- R9: Nazwa „Spotify tools” zawiera nazwę marki Spotify (DEC-12). Skutek: Spotify może zakwestionować nazwę albo zablokować aplikację; `design.md` sam ostrzega przed udawaniem oficjalnego produktu. Co ogranicza: dopisek o nieoficjalnym narzędziu (A16), własne logo, akcent w innym odcieniu niż logo Spotify, sprawdzenie wytycznych marki w Fazie A. Ryzyko przyjęte przez właściciela.
- Źródła o Spotify: [Update on Developer Access and Platform Security (6.02.2026)](https://developer.spotify.com/blog/2026-02-06-update-on-developer-access-and-platform-security) · [February 2026 Web API Dev Mode Changes — Migration Guide](https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide) · [Web API quota updates for Development Mode (23.07.2026)](https://developer.spotify.com/blog/2026-07-23-web-api-quota-updates). Stan na 22.11.2026; Faza A sprawdza aktualność.

## 13. Jak budować z tą specyfikacją
**Zadania właściciela poza kodem:**
1. Commit „Specyfikacja v1” z dokumentami (po utworzeniu repozytorium, zadanie 2) — przed Fazą A.
1a. Aktywne konto Spotify Premium na koncie, na którym rejestrujesz aplikację — przed zadaniem 4 i przez cały czas korzystania z aplikacji (R7).
2. Folder projektu z repozytorium git (agent sprawdzi i zaproponuje `git init`) — przed v1. Uwaga: folder leży na Pulpicie; jeśli Pulpit jest synchronizowany z OneDrive, warto przenieść projekt poza synchronizację.
3. Opcjonalnie: instalacja Trail-code w nowej sesji — przed Fazą A.
4. Rejestracja aplikacji w panelu deweloperskim Spotify, ustawienie adresu powrotu (adres lokalny), dodanie swojego konta jako użytkownika trybu deweloperskiego — przed sprawdzeniem z R1 na początku Fazy A.
5. Wpisanie identyfikatora aplikacji Spotify do `.env` — przed F01.
6. Kopia jednej playlisty z niedostępnymi utworami (np. „TEST – Poranek”) do pierwszego sprawdzenia na prawdziwym koncie — przed F06-KA6.
7. Prywatne repozytorium na GitHub i przegląd repozytorium pod kątem kluczy — przed pierwszym wysłaniem kodu.
8. Konto w usłudze hostingu (np. Vercel) połączone z prywatnym repozytorium; dopisanie publicznego adresu jako adresu powrotu w Spotify — przed F08.
9. Wybór 4 znajomych i dodanie ich kont Spotify w panelu Spotify (DEC-14) (adresy e-mail zostają w panelu, nie trafiają do repozytorium ani do rozmowy z agentem) — przed F08-KA2.

Zadania 4–6 warto zrobić przed rozpoczęciem liczenia czasu, bo nie wymagają agenta. Do sprawdzenia odsłuchu (F07-KA7) potrzebujesz konta Premium.

**Fazy:** Faza A (plan, poziom Najwyższy, raz) → Faza B (jedna karta w jednej sesji, poziom z karty) → Faza C (weryfikacja w osobnej sesji, poziom Najwyższy; przy tym czasie tylko F06 i całe MVP — DEC-5). Szczegóły — prompt, część „Sposób pracy”. W Claude Code nowa sesja albo `/clear` przed każdą kartą.

```
Faza A · poziom Najwyższy
Przeczytaj AGENTS.md, docs/specyfikacja.md i wszystkie karty w docs/funkcje/. Zacznij od przeglądu specyfikacji (PASS / WARNING / FAIL) i sprawdź w aktualnej dokumentacji Spotify założenia z sekcji 8 (decyzje dla Fazy A), zaczynając od ryzyka R1. Potem przygotuj docs/plan.md według sekcji 13 specyfikacji. Nie pisz kodu. Jeśli coś w specyfikacji jest niejasne lub sprzeczne, wypisz pytania na końcu planu i zatrzymaj się.
```

```
Faza B · poziom z karty
Zbuduj funkcję F06 według docs/funkcje/F06-zapis-zamiany.md i części F06 w docs/plan.md. Przestrzegaj AGENTS.md. Zacznij od planu w 3–5 punktach.
```

```
Faza C · poziom Najwyższy
Zweryfikuj funkcję F06. Przeczytaj AGENTS.md, docs/funkcje/F06-zapis-zamiany.md, sekcję 7 docs/specyfikacja.md, zmiany z commita „F06: Zapis zamiany na playliście” i wnioski dotyczące zmienionych plików. Sprawdź każde kryterium akceptacji z dowodem, niezmienniki i listę kontrolną weryfikacji. Nie poprawiaj kodu. Zapisz raport z werdyktem PASS / WARNING / FAIL i sposobem odtworzenia każdego znaleziska w docs/weryfikacja/F06.md.
```

**Zawartość repozytorium:**
| Element | Ścieżka | Powstaje | Kryterium |
|---|---|---|---|
| README | `README.md` | specyfikacja, prowadzony do końca budowy | sekcje według wzoru; brak znaczników `[uzupełnia: …]`; brak tokenów i danych konta |
| Materiały wejściowe | `docs/brief.md`, `prototyp/prototyp_v4.html`, `docs/wnioski-z-testow.md` | przed specyfikacją | testerzy oznaczeni T1, T2; obserwacje oddzielone od interpretacji |
| Wygląd | `design.md` | przed specyfikacją (DEC-9) | plik istnieje; aplikacja z niego korzysta |
| Specyfikacja i karty | `docs/specyfikacja.md`, `docs/funkcje/` | specyfikacja | wersja i data w nagłówku; karta dla każdej funkcji z sekcji 10 |
| Zasady dla agentów | `AGENTS.md`, `CLAUDE.md` | specyfikacja | zasady ochrony danych i niezmienniki N1–N6, N2a |
| Plan techniczny | `docs/plan.md` | Faza A | statusy kart; „Później”, „Następny krok” (i „Wnioski” bez Trail-code) |
| Raporty weryfikacji | `docs/weryfikacja/F00.md`… , `docs/weryfikacja/MVP.md` | Faza C | werdykt dla każdej karty; bramka danych odhaczona z datą |
| Testy aplikacji z ludźmi | `docs/wnioski-z-testow-aplikacji.md` | po zbudowaniu MVP | obserwacje oddzielone od interpretacji |
| Kod i testy | według `docs/plan.md` | Faza B | testy jednym poleceniem, na atrapie Spotify, przechodzą |
| Konfiguracja | `.env.example`, `.gitignore` | F00 | `.env.example` bez wartości; `.gitignore` obejmuje `.env` |
| Historia zmian | historia git | Faza B | osobny commit dla każdej karty („F03: …”) |

**Czego w repozytorium nie ma,** także w historii: pliku `.env`, tokenów Spotify, eksportów prawdziwych playlist ani zrzutów ekranu z prawdziwego konta.

---

## Samokontrola (Etap 4)
| Nr | Kryterium | Wynik |
|---|---|---|
| S1 | Każda funkcja i decyzja ma źródło | ✅ |
| S2 | Każdy wniosek z testów ma decyzję | ✅ |
| S3 | Otwarte decyzje mają odpowiedź albo są Q | ✅ |
| S4 | Listy „W MVP” i „Później”; liczba kart w dostępnym czasie | ✅ — F00 + 8 kart w około 5 h 50 min przy 6 h (DEC-17); zapas około 10 min (R6) |
| S5 | Każde pole ma kategorię; pola osobowe — cel i kto widzi | ✅ |
| S6 | Poziom ochrony określony; zasady w `AGENTS.md` | ✅ — P0 zaakceptowany 22.11.2026; zasady i niezmienniki w `AGENTS.md` |
| S7 | Karty z kryteriami, zależnościami, złożonością i „Do przeczytania” | ✅ — 9 kart w `docs/funkcje/` (F04 scalona z F03) |
| S8 | Kryterium dostępu do cudzych danych | ✅ — dotyczy cudzych playlist (N5, F03-KA2) |
| S9 | Agent bez prawdziwych danych i kluczy | ✅ |
| S10 | Brak prawdziwych danych osób | ✅ |
| S11 | Spójne nazwy | ✅ |
| S12 | Brak kodu i decyzji Fazy A | ✅ |
| S13 | A i N zaakceptowane | ✅ — A1–A16 i N1–N6 zaakceptowane 22.11.2026; A17–A19, wyjątek od N2, N2a i brak domyślnego zaznaczenia w A1 — 23.11.2026; nowe brzmienie A7, N2 i N4 — DEC-20, 23.11.2026 |
| S14 | Zachowanie przy błędzie | ✅ — F01, F02, F05, F06, F07, F08, F09 |
| S15 | `README.md` według wzoru | ✅ — znaczniki `[uzupełnia: …]` tylko w miejscach dla F00, Fazy C i właściciela; bez haseł, kluczy i danych osobowych; lista zawartości repozytorium w sekcji 13 |
