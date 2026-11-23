# F01 · Logowanie i wylogowanie przez Spotify
**Status:** do zrobienia · **Priorytet:** MVP-1 · **Złożoność:** wysoka → poziom Wysoki — pierwsze połączenie z zewnętrzną usługą i obsługa tokenu dostępu
**Zależy od:** F00 · **Źródło:** brief („Poza prototypem”: logowanie), DEC-3, DEC-6, A10, A16

## Do przeczytania
AGENTS.md · docs/specyfikacja.md: sekcja 6 (Konto Spotify), sekcja 7 (uprawnienia, N3, N6, zasady 3–6), sekcja 8 (decyzja Fazy A nr 1) · design.md: sekcja 13 (Ekran logowania, Sesja wygasła, Komunikat w treści) · docs/plan.md: część F01

## Cel
Użytkownik loguje się swoim kontem Spotify, a aplikacja dostaje tylko te uprawnienia, których potrzebuje, i nie zostawia po sobie tokenu ani danych konta.

## Zachowanie
1. E0: logo i nazwa aplikacji, jedno zdanie opisu, przycisk „Zaloguj przez Spotify”, dopisek „Nieoficjalne narzędzie, niezwiązane ze Spotify” (A16).
2. Kliknięcie przycisku → strona Spotify z listą uprawnień z sekcji 7 → po zgodzie powrót na E1.
3. Na E1 widać nazwę wyświetlaną konta i przycisk „Wyloguj”; dopisek z A16 jest w stopce każdego ekranu.
4. „Wyloguj” usuwa token i dane konta z przeglądarki i prowadzi na E0.
5. Gdy token wygaśnie: aplikacja odnawia go bez utraty bieżącego ekranu albo pokazuje dialog „Sesja wygasła. Zaloguj się ponownie.” — wariant ustala Faza A.

## Dane
Czyta Konto Spotify: identyfikator, nazwa wyświetlana, kraj, konto Premium. Nie pobiera e-maila ani daty urodzenia; jeśli uprawnienie do odtwarzania obejmuje e-mail (R8), aplikacja go nie odczytuje ani nie wyświetla. Token i dane konta są tylko w pamięci tej karty przeglądarki (miejsce według Fazy A), do wylogowania lub zamknięcia karty (A10).

## Kryteria akceptacji
- F01-KA1 [ręcznie]: Gdy użytkownik zaloguje się i zgodzi na uprawnienia, to trafia na E1 ze swoją nazwą wyświetlaną.
- F01-KA2 [test]: Gdy użytkownik odmówi uprawnień na stronie Spotify, to wraca na E0 z komunikatem „Bez dostępu do playlist aplikacja nie może działać.”
- F01-KA3 [test]: Gdy logowanie się zakończy, to w adresie strony nie ma tokenu ani kodu, a w logach konsoli nie ma tokenu (N3).
- F01-KA4 [test]: Gdy użytkownik kliknie „Wyloguj”, to token znika z przeglądarki, a po odświeżeniu widać E0.
- F01-KA5 [test]: Gdy token wygaśnie w trakcie pracy, to aplikacja odnawia go bez utraty bieżącego ekranu albo pokazuje „Sesja wygasła. Zaloguj się ponownie.” — wybór z Fazy A; wpisany wybór na E4 nie jest wysyłany bez ponownego kliknięcia „Zapisz”.
- F01-KA6 [test]: Gdy „Użytkownik A” się wyloguje, a na tym samym komputerze zaloguje się „Użytkownik B”, to B widzi tylko swoje 2 playlisty i swoją nazwę, a pamięć przeglądarki nie zawiera danych A (N6).

## Przypadki brzegowe i błędy
- Brak połączenia przy logowaniu: „Brak połączenia ze Spotify. Sprawdź internet i spróbuj ponownie.” z przyciskiem „Spróbuj ponownie” (sekcja 9).
- Powrót ze Spotify z błędem albo nieważnym kodem: E0 z komunikatem „Nie udało się zalogować. Spróbuj ponownie.”, bez szczegółów technicznych.
- Podwójne kliknięcie „Zaloguj przez Spotify”: jedno przejście do Spotify.
- Konto spoza listy dostępu w trybie deweloperskim: komunikat dodaje F08 (F08-KA3).

## Ochrona danych
Poziom P0. Token i dane konta nie trafiają do adresu strony, logów, komunikatów błędów ani nazw plików. Testy na kontach „Użytkownik A” i „Użytkownik B” z atrapy.

## Poza zakresem tej karty
Wczytywanie playlist (F02), informacja o danych na E0 i komunikat o braku dostępu (F08), publiczny adres powrotu (F08).

## Jak sprawdzić ręcznie
1. W trybie atrapy zaloguj się jako Użytkownik A i sprawdź nazwę przy „Wyloguj”.
2. Sprawdź pasek adresu — nie powinno w nim być tokenu ani kodu.
3. Wyloguj się, odśwież stronę, zaloguj jako Użytkownik B i sprawdź, czy widzisz tylko jego 2 playlisty.
4. Na swoim prawdziwym koncie (po rejestracji aplikacji, zadanie 4 w sekcji 13) zaloguj się i sprawdź listę uprawnień na stronie Spotify.
