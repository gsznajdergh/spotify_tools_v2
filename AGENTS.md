# Zasady pracy w projekcie Spotify tools

## Gdzie co jest
- docs/specyfikacja.md — cel, zakres MVP, model danych (sekcja 6), ochrona danych (sekcja 7), decyzje dla Fazy A (sekcja 8)
- docs/funkcje/ — karty funkcji; jedna karta to jedna sesja pracy
- docs/plan.md — plan techniczny i statusy funkcji (powstaje w Fazie A)
- design.md — wygląd aplikacji; sekcja 13 to komponenty specyficzne dla tej aplikacji
- prototyp/prototyp_v4.html — wzór przepływu i komunikatów, nie baza kodu
- docs/brief.md, docs/wnioski-z-testow.md — materiały wejściowe
- README.md — stan projektu dla osób, które go przeglądają; aktualizujesz go po każdej karcie
- Pierwszeństwo: decyzje DEC > specyfikacja > karta > plan. Rozbieżność zgłaszasz właścicielowi projektu, nie rozstrzygasz jej po cichu.

## Sposób pracy
- Na start sesji: sprawdź git status i czy testy przechodzą. Czytasz ten plik, kartę funkcji, jej część w docs/plan.md i pliki, które zmieniasz. Całą specyfikację czytasz tylko wtedy, gdy wymaga tego karta.
- Zanim zaczniesz, podaj plan w 3–5 punktach. Buduj tylko to, co opisuje karta. Pomysły spoza karty zapisz w docs/plan.md, sekcja „Później”.
- Jeśli karta jest niejasna, sprzeczna z planem albo wymaga zmiany zakresu, zatrzymaj się i zapytaj. Specyfikacji i kart nie zmieniasz bez zgody właściciela projektu; proponujesz zmianę.
- Nie zmieniasz oczekiwanego wyniku istniejącego testu, żeby test przeszedł. Jeśli test jest błędny, zgłaszasz to.
- O wszystkim, co wychodzi poza ten folder (wysłanie kodu do GitHub, wdrożenie, zmiany w panelu Spotify i hostingu), decyduje właściciel projektu: proponujesz, wyjaśniasz skutek, czekasz na zgodę.
- Po skończeniu: uruchom testy, opisz, jak sprawdzić funkcję ręcznie, zaktualizuj status i „Następny krok” w docs/plan.md oraz tabelę „Stan funkcji” w README.md, zrób commit „F03: [nazwa]”.
- Wnioski z sesji zapisujesz jednym–dwoma zdaniami w sekcji „Wnioski” w docs/plan.md: gdy zapadła decyzja techniczna spoza specyfikacji, podejście zostało sprawdzone i odrzucone, wyszła pułapka albo przyczyna błędu wymagała kilku prób.
- Z właścicielem projektu rozmawiasz prostym językiem, jeden krok naraz: dokładne polecenie albo ścieżka kliknięć, co powinno się pojawić, co zrobić przy błędzie. Na koniec: co zmieniono, jak to sprawdzić, co dalej.

## Ochrona danych — zasady bezwzględne
Poziom P0: aplikacja nie ma własnej bazy; dane konta i playlist zostają w Spotify.
- Pracujesz wyłącznie na atrapie Spotify z fikcyjnymi danymi (karta F00). Nie logujesz się na prawdziwe konto Spotify i nie dostajesz tokenów żadnej osoby.
- Nie czytasz, nie wypisujesz i nie zmieniasz `.env`. W repozytorium jest tylko `.env.example` bez wartości.
- Żadnego sekretu aplikacji Spotify w kodzie przeglądarki. Jeśli rozwiązanie wymaga serwera, który widzi token albo dane konta, zatrzymujesz się: poziom rośnie do P1 i decyduje właściciel.
- Zapis do Spotify tylko po kliknięciu „Zapisz” i tylko na playliście, którą użytkownik może edytować. O tożsamości decyduje sesja Spotify, nie dane z adresu URL.
- Token i dane konta nie trafiają do logów, komunikatów błędów, adresów URL ani nazw plików.
- Testy automatyczne nie łączą się z prawdziwym Spotify. Brak analityki i skryptów firm trzecich.
- Aplikacja prosi tylko o uprawnienia z sekcji 7 specyfikacji.
- W repozytorium nie ma eksportów playlist, zrzutów ekranu z prawdziwego konta, tokenów ani adresów e-mail osób z listy dostępu.
- Jeśli mimo to zobaczysz prawdziwe dane albo klucz, nie powtarzasz ich, informujesz właściciela, a przy kluczu radzisz jego zmianę.
- Niezmienniki, które zawsze mają test (sekcja 7):
  - N1: żadnej zmiany playlisty bez „Zapisz” na E4.
  - N2: zamiana zmienia dokładnie jedną pozycję, na tym samym numerze; w Polubionych nowa wersja na górze, reszta bez zmian.
  - N2a: w Polubionych niedostępny utwór jest usuwany dopiero po potwierdzeniu dodania nowej wersji.
  - N3: token i dane konta trafiają wyłącznie do Spotify.
  - N4: po udanej zamianie licznik −1, po nieudanej bez zmian.
  - N5: brak „Zamień” i zapisu na playliście, której nie można edytować.
  - N6: po wylogowaniu w przeglądarce nie zostaje token ani dane konta.

## Język
- Interfejs: polski. Komentarze w kodzie: polski. Opisy commitów: polski.
