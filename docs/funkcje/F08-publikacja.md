# F08 · Publikacja i dostęp dla kilku osób
**Status:** do zrobienia · **Priorytet:** MVP-2 · **Złożoność:** średnia → poziom Średni — konfiguracja hostingu i adresów powrotu oraz informacja dla użytkowników, bez nowej logiki danych
**Zależy od:** F06; weryfikacja Fazy C całego MVP przed udostępnieniem · **Źródło:** DEC-6, DEC-11, DEC-14, R7, bramka prawdziwych danych

## Do przeczytania
AGENTS.md · docs/specyfikacja.md: sekcja 4 (role), sekcja 7 (bramka prawdziwych danych, N6), sekcja 8 (decyzja Fazy A nr 8), sekcja 12 (R7), sekcja 13 (zadania właściciela 7–9) · design.md: sekcja 13 (Ekran logowania, Komunikat w treści) · docs/plan.md: część F08

## Cel
Właściciel i najwyżej 4 znajomych korzystają z aplikacji pod publicznym adresem, każdy na swoim koncie Spotify (DEC-6, DEC-14).

## Zachowanie
1. Aplikacja jest opublikowana jako strona statyczna w usłudze wybranej w Fazie A (DEC-11); publiczny adres jest dopisany jako adres powrotu w panelu Spotify (zadanie właściciela 8).
2. Logowanie działa z publicznego adresu tak jak lokalnie.
3. Na E0 jest informacja: „Aplikacja odczytuje Twoje playlisty w Spotify i niczego nie przechowuje. Zmienia playlistę tylko wtedy, gdy klikniesz „Zapisz”.”
4. Osoba spoza listy dostępu w Spotify dostaje zrozumiały komunikat zamiast błędu technicznego.
5. O wysłaniu kodu i wdrożeniu decyduje właściciel (AGENTS.md); agent przygotowuje konfigurację i opisuje kroki.

## Dane
Brak nowych danych. Listę osób z dostępem prowadzi właściciel w panelu Spotify; adresy e-mail tych osób nie trafiają do repozytorium ani do rozmowy z agentem.

## Kryteria akceptacji
- F08-KA1 [ręcznie]: Gdy właściciel otworzy publiczny adres i zaloguje się, to trafia na E1 ze swoimi playlistami.
- F08-KA2 [ręcznie]: Gdy druga osoba z listy dostępu zaloguje się na swoim komputerze, to widzi tylko swoje playlisty.
- F08-KA3 [test]: Gdy Spotify odmówi dostępu, bo konta nie ma na liście, to E0 pokazuje „Twoje konto nie ma jeszcze dostępu do aplikacji. Poproś właściciela o dodanie.”
- F08-KA4 [test]: Gdy otworzy się E0, to widać informację o danych.
- F08-KA5 [ręcznie]: Gdy właściciel przejrzy opublikowaną wersję, to w kodzie strony nie ma sekretu aplikacji Spotify ani tokenów.
- F08-KA6 [ręcznie]: Gdy właściciel doda w panelu Spotify 4 znajomych, to każdy z nich loguje się bez komunikatu o braku dostępu; szóste konto, którego nie da się dodać, dostaje komunikat z F08-KA3 (DEC-14).

## Przypadki brzegowe i błędy
- Adres powrotu niezgodny z panelem Spotify: logowanie z publicznego adresu się nie udaje; README opisuje, co sprawdzić.
- Limit zapytań jest wspólny dla wszystkich użytkowników (R4): przy kilku osobach naraz obowiązuje zachowanie z F02-KA4.
- Wygaśnięcie Premium właściciela aplikacji wyłącza aplikację dla wszystkich (R7); informacja w README, „Znane ograniczenia”.

## Ochrona danych
Poziom P0. Przed udostępnieniem innym osobom: bramka prawdziwych danych odhaczona z datą i test N6 przechodzi. Hosting widzi adresy IP odwiedzających — warunki do sprawdzenia (sekcja 7). Brak analityki i skryptów firm trzecich.

## Poza zakresem tej karty
Dostęp dla więcej niż 5 osób (Później), wersja na telefon, własna domena.

## Jak sprawdzić ręcznie
1. Otwórz publiczny adres i zaloguj się swoim kontem.
2. Poproś znajomego z listy dostępu, żeby zalogował się na swoim komputerze i potwierdził, że widzi tylko swoje playlisty.
3. Otwórz źródło strony w przeglądarce i wyszukaj słowa „secret” i „token” — nie powinno być wartości.
