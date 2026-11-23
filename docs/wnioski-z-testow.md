# Wnioski z testów prototypu: Spotify tools
Źródło: notatki właściciela z testów (notatki.md). Testowany prototyp przed wersją v4; obie zmiany wynikające z testów są już w prototypie v4 (`prototyp/prototyp_v4.html`).

**Testerzy:** 2 osoby (DEC-16), oznaczone T1 i T2. Notatki nie mówią, czy testerzy mają własne duże playlisty w Spotify, czyli na ile odpowiadają grupie docelowej.

**Założenie o użyteczności z briefu** (po podmianie licznik maleje o 1, a niedostępny utwór jest zastąpiony): w notatkach brak wyniku — niepotwierdzone (R3).

## T1 · Brak działania na playliście
- **Obserwacja (co powiedział T1):** „Gdy wchodzę na playlistę, nie wiem co zrobić. Mam tylko listę utworów.”
- **Interpretacja:** użytkownik szuka naprawy tam, gdzie widzi szary utwór, czyli na playliście, a nie tylko na liście utworów niedostępnych.
- **Wzorzec czy pojedyncza opinia:** w notatkach oznaczone jako wzorzec; z notatek wynika jedna wypowiedź (1 z 2 testerów).
- **Decyzja:** zmiana — przycisk „Zamień” przy każdym niedostępnym utworze na playliście, po zapisie powrót na playlistę (W1, DEC-1).
- **Uzasadnienie (z notatek):** edycja będzie możliwa, gdy użytkownik dostrzeże ją z poziomu playlisty, a nie tylko z listy utworów niedostępnych.
- **Gdzie:** E2, E4, karty F03 i F05.

## T2 · Niepełna ścieżka nawigacji
- **Obserwacja (co powiedział T2):** brakuje pełnej ścieżki przejść między formularzami; widoczny jest tylko aktualny poziom i poziom poprzedni.
- **Interpretacja:** użytkownik chce wrócić do dowolnego wcześniejszego ekranu jednym kliknięciem.
- **Wzorzec czy pojedyncza opinia:** pojedyncza opinia (1 z 2).
- **Decyzja:** zmiana — ścieżka nawigacji na górze każdego ekranu, np. „Playlisty › Poranek › Wybierz zamiennik” (W2, DEC-2); do sprawdzenia w kolejnych testach.
- **Uzasadnienie (z notatek):** daje użytkownikowi łatwość powrotu do dowolnego formularza.
- **Gdzie:** wszystkie ekrany, sekcja 9 specyfikacji, `design.md` sekcja 13.

## Co dalej
Krótki test działającego MVP na koncie właściciela przed udostępnieniem innym osobom (R3); wyniki w `docs/wnioski-z-testow-aplikacji.md`.
