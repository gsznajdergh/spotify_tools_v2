name: spotify-inspired
description: System projektowy inspirowany interfejsem spotify.com / open.spotify.com — ciemny motyw, zielony akcent, pigułkowe przyciski, okładki w roli głównej.
version: 1.1
source: spotify.com (web player, listopad 2026)
changes: "1.1 · 23.11.2026 — zmiany dla Spotify tools zaakceptowane przez właściciela (DEC-18 w SPEC.md): kontrast niedostępnego utworu, rozmiary tekstu, nowe komponenty (sekcja 13), własny odcień akcentu"

colors:
  brand-green: "#1ed760"        # play/pause, aktywna nawigacja, główne CTA — ZMIANA 28.11.2026 (DEC-21): Spotify tools używa tego odcienia wprost; wymóg własnego odcienia z 23.11.2026 wycofany
  brand-green-hover: "#1db954"  # hover zielonych CTA, rzadkie obramowania — ZMIANA 28.11.2026 (DEC-21): używany wprost w Spotify tools
  on-green: "#000000"           # tekst i ikony na zielonym
  bg-base: "#121212"            # tło strony, sidebar, pasek odtwarzacza
  bg-black: "#000000"           # tło za panelami (szczeliny między kartami layoutu)
  surface-dark: "#181818"       # karty, dialogi
  surface-mid: "#1f1f1f"        # pigułki, wyszukiwarka, okrągłe przyciski, tagi
  surface-card: "#252525"       # hover kart, dropdowny
  surface-card-alt: "#272727"   # naprzemienne wiersze list / hover wiersza utworu
  surface-light: "#eeeeee"      # jasna pigułka (CTA marketingowe)
  text-base: "#ffffff"          # tekst główny
  text-secondary: "#b3b3b3"     # tekst drugorzędny, nieaktywna nawigacja
  text-meta: "#cbcbcb"          # metadane
  text-negative: "#f3727f"      # błędy
  text-warning: "#ffa42b"       # ostrzeżenia
  text-info: "#539df5"          # komunikaty informacyjne
  border-default: "#4d4d4d"     # domyślne obramowania, separatory, badge "E"
  border-strong: "#7c7c7c"      # obramowanie przycisków outline, ring inputów

typography:
  font-family-body: "SpotifyMixUI, CircularSp, 'Helvetica Neue', Helvetica, Arial, sans-serif"
  font-family-title: "SpotifyMixUITitle, CircularSp, 'Helvetica Neue', Helvetica, Arial, sans-serif"
  font-family-substitute: "Inter, 'Helvetica Neue', Arial, sans-serif"   # do użycia we własnym produkcie
  hero:            { size: 96px, weight: 900, line-height: 1.0, letter-spacing: -0.04em }
  title-large:     { size: 32px, weight: 700, line-height: 1.2, letter-spacing: -0.02em }
  section-title:   { size: 24px, weight: 700, line-height: 1.2 }
  feature-heading: { size: 18px, weight: 600, line-height: 1.3 }
  body-bold:       { size: 16px, weight: 700, line-height: 1.5 }
  body:            { size: 16px, weight: 400, line-height: 1.5 }
  # ZMIANA 23.11.2026: tekst w wierszach, przyciskach i nawigacji co najmniej 16px; 14px tylko dla drugorzędnych metadanych (album, rok, dopiski)
  button:          { size: 16px, weight: 700, line-height: 1.0, letter-spacing: 0.16px }
  button-upper:    { size: 16px, weight: 700, line-height: 1.0, letter-spacing: 1.2px, transform: uppercase }
  nav-link:        { size: 16px, weight: 400 }
  nav-link-active: { size: 16px, weight: 700 }
  caption:         { size: 16px, weight: 400, line-height: 1.5 }
  small:           { size: 14px, weight: 400, line-height: 1.5 }
  small-bold:      { size: 14px, weight: 700, line-height: 1.5 }
  badge:           { size: 14px, weight: 700, line-height: 1.33 }

rounded:
  none: 0px
  minimal: 2px     # badge "E"
  xs: 4px          # inputy tekstowe
  sm: 6px          # okładki albumów
  md: 8px          # karty, dialogi, panele layoutu
  lg: 10px
  xl: 20px
  pill: 500px      # przyciski, wyszukiwarka
  full: 9999px
  circle: 50%      # przycisk play, avatary artystów

spacing:
  xxs: 2px
  xs: 4px
  sm: 8px
  md: 12px
  base: 16px
  lg: 24px
  xl: 32px
  xxl: 48px

shadows:
  elevated: "0 8px 8px rgba(0,0,0,0.3)"
  dialog: "0 8px 24px rgba(0,0,0,0.5)"
  input-inset: "0 1px 0 #121212, inset 0 0 0 1px #7c7c7c"

motion:
  fast: "100ms ease-out"     # hover tła, kolor tekstu
  base: "200ms ease-out"     # pojawienie się przycisku play na karcie
  scale-press: "scale(0.96)" # :active na przyciskach
  scale-hover: "scale(1.04)" # :hover na przycisku play

components:
  button-primary:   { bg: "{colors.brand-green}", fg: "{colors.on-green}", radius: "{rounded.pill}", padding: "8px 32px", type: "{typography.button}" }
  button-secondary: { bg: transparent, fg: "{colors.text-base}", border: "1px solid {colors.border-strong}", radius: "{rounded.pill}", padding: "8px 24px" }
  button-light:     { bg: "{colors.surface-light}", fg: "{colors.surface-dark}", radius: "{rounded.pill}", padding: "8px 32px" }
  button-dark-pill: { bg: "{colors.surface-mid}", fg: "{colors.text-base}", radius: "{rounded.full}", padding: "8px 16px" }
  button-play:      { bg: "{colors.brand-green}", fg: "{colors.on-green}", radius: "{rounded.circle}", size: 48px }
  icon-button:      { bg: "{colors.surface-mid}", fg: "{colors.text-secondary}", radius: "{rounded.circle}", padding: 8px }
  card:             { bg: "{colors.surface-dark}", hover-bg: "{colors.surface-card}", radius: "{rounded.md}", padding: 12px }
  artwork:          { radius: "{rounded.sm}", shadow: "{shadows.elevated}" }
  search-input:     { bg: "{colors.surface-mid}", radius: "{rounded.pill}", padding: "12px 48px", focus: "{shadows.input-inset}" }
  text-input:       { bg: "{colors.surface-mid}", radius: "{rounded.xs}", padding: "12px 16px", focus: "{shadows.input-inset}" }
  track-row:        { bg: transparent, hover-bg: "{colors.surface-card-alt}", radius: "{rounded.xs}", padding: "8px 16px", height: 56px }
  dialog:           { bg: "{colors.surface-dark}", radius: "{rounded.md}", shadow: "{shadows.dialog}" }
  dropdown:         { bg: "{colors.surface-card}", radius: "{rounded.xs}", shadow: "{shadows.elevated}", padding: 4px }
  chip:             { bg: "{colors.surface-mid}", active-bg: "{colors.text-base}", active-fg: "#000000", radius: "{rounded.pill}", padding: "4px 12px", type: "{typography.caption}" }
---

# Design system inspirowany Spotify

## 1. Przegląd

Interfejs Spotify jest **dark-first**: prawie czarne tło, na którym kolor dostarczają okładki albumów, a jedynym stałym akcentem marki jest zielony. Hierarchię buduje się kontrastem typografii (bardzo grube, ciasne nagłówki vs. spokojny, szary tekst pomocniczy) i stopniowaniem jasności powierzchni — nie liniami ani ramkami.

**Zasady:**
1. **Treść jest bohaterem.** Okładki, zdjęcia artystów i gradienty z ich kolorów robią całą „kolorystykę”. UI pozostaje neutralne.
2. **Zielony = akcja.** `brand-green` rezerwujemy dla jednego głównego działania na ekranie (Play, „Zapisz”). Nie używamy go do dekoracji ani dużych powierzchni.
3. **Elewacja przez jasność.** Każdy poziom „wyżej” jest o krok jaśniejszy (`#121212 → #181818 → #1f1f1f → #252525`). Cienie tylko dla elementów pływających.
4. **Pigułki i koła.** Przyciski są w pełni zaokrąglone, przycisk play jest kołem; karty i panele mają łagodne 8px.
5. **Ukryte, póki niepotrzebne.** Akcje drugorzędne (play na karcie, „…” w wierszu utworu) pojawiają się na hover/focus.

## 2. Kolory

| Rola | Token | Hex | Użycie |
|---|---|---|---|
| Akcent | `brand-green` | `#1ed760` | Główne CTA, play, aktywny stan, postęp odtwarzania przy hover |
| Akcent hover | `brand-green-hover` | `#1db954` | Hover zielonych przycisków |
| Tło | `bg-base` | `#121212` | Strona, panele |
| Tło zewnętrzne | `bg-black` | `#000000` | Przestrzeń między panelami layoutu |
| Powierzchnia 1 | `surface-dark` | `#181818` | Karty, dialogi |
| Powierzchnia 2 | `surface-mid` | `#1f1f1f` | Inputy, pigułki, chipy |
| Powierzchnia 3 | `surface-card` | `#252525` | Hover kart, menu |
| Tekst | `text-base` | `#ffffff` | Tytuły, aktywne elementy |
| Tekst pomocniczy | `text-secondary` | `#b3b3b3` | Artyści, metadane, nieaktywna nawigacja |
| Błąd | `text-negative` | `#f3727f` | Komunikaty błędów, utwór niedostępny |
| Ostrzeżenie | `text-warning` | `#ffa42b` | Ostrzeżenia |
| Info | `text-info` | `#539df5` | Komunikaty informacyjne |

**Kontrast:** biały na `#121212` ≈ 18:1, `#b3b3b3` na `#121212` ≈ 9:1, `#f3727f` na `#121212` ≈ 6.7:1, `#ffa42b` ≈ 9.5:1, `#539df5` ≈ 6.7:1 — wszystkie spełniają WCAG AA. Czarny na `#1ed760` ≈ 12:1; **nie** stawiamy białego tekstu na zielonym.

**Akcent w Spotify tools (zmiana 28.11.2026, DEC-21):** aplikacja używa zieleni z logo Spotify — `--color-accent: #1ed760`, `--color-accent-hover: #1db954` (`src/style/zmienne.css`). Czarny tekst na nich ma kontrast 10,9:1 i 8,1:1, nadal tylko dla jednego głównego działania na ekranie. Zastępuje wymóg własnego odcienia z 23.11.2026 i wybrany wtedy miętowy `#3fe0b0`; odrębność od Spotify trzyma się na własnej nazwie i własnym logo (sekcja 11).

**Gradient nagłówka:** strony playlist/albumów mają u góry gradient z dominującego koloru okładki do `bg-base`:
```css
background: linear-gradient(180deg, var(--artwork-color) 0%, #121212 100%);
```
Pod nim drugi, subtelniejszy gradient (`rgba(0,0,0,.6)` → `bg-base`) za paskiem akcji.

## 3. Typografia

Spotify używa autorskich krojów **SpotifyMixUI / SpotifyMixUITitle** (rodzina Circular). Są zastrzeżone — we własnym produkcie używaj **Inter** (lub *Figtree* / *Plus Jakarta Sans* dla bardziej geometrycznego charakteru), zmniejszając letter-spacing przycisków uppercase do ok. 1.2px.

| Styl | Rozmiar / waga | Zastosowanie |
|---|---|---|
| `hero` | 96 / 900, -0.04em | Tytuł playlisty/albumu w nagłówku (skaluje się w dół do 32px) |
| `title-large` | 32 / 700, -0.02em | Tytuły stron |
| `section-title` | 24 / 700 | Nagłówki sekcji („Ostatnio odtwarzane”) |
| `feature-heading` | 18 / 600 | Tytuły kart wyróżnionych |
| `body` | 16 / 400 | Tekst ciągły |
| `button` | 16 / 700 | Przyciski |
| `caption` | 16 / 400 | Tytuły i wykonawcy utworów w liście, opisy, ścieżka nawigacji |
| `small` | 14 / 400 | Tylko drugorzędne metadane: album, rok, czas trwania, dopiski |

**Zmiana 23.11.2026 (Spotify tools):** Spotify używa 14 px dla tytułów utworów i przycisków oraz 12 px dla metadanych. W tej aplikacji tekst w wierszach, przyciskach i nawigacji ma co najmniej 16 px, a 14 px tylko drugorzędne metadane; nic nie jest mniejsze niż 14 px.

Zasady: nagłówki zawsze bold z ujemnym trackingiem; tekst pomocniczy zawsze w `text-secondary`; maks. 2 linie z `text-overflow: ellipsis` w kartach i wierszach; czasy i liczby z `font-variant-numeric: tabular-nums`.

## 4. Layout

Web player to **siatka trzech paneli** na czarnym tle, z odstępem 8px między nimi:

```
┌──────────────────────────── top bar (64px): logo · home · search · konto ─┐
├───────────┬─────────────────────────────────────────┬─────────────────────┤
│ Biblioteka│  Widok główny (scroll)                  │ Panel „Teraz gra”   │
│ 280–420px │  nagłówek z gradientem                  │ 280–420px (opcjon.) │
│ (zwijany  │  sekcje kart w siatce / lista utworów   │                     │
│  do 72px) │                                         │                     │
├───────────┴─────────────────────────────────────────┴─────────────────────┤
│ Pasek odtwarzacza (72–90px): utwór · kontrolki + postęp · głośność        │
└───────────────────────────────────────────────────────────────────────────┘
```

- Panele: `bg-base`, `border-radius: 8px`, odstęp `8px`, tło za nimi `#000`.
- Padding wewnętrzny widoku głównego: 24px (desktop), 16px (mobile).
- **Siatka kart:** `grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 24px;` — na stronie głównej sekcje są jednym rzędem z „Pokaż wszystko” po prawej.
- **Szybki dostęp** (góra strony głównej): siatka 2–4 kolumn poziomych kafelków 64px (miniatura + tytuł), `surface-mid` z hoverem.
- Maks. szerokość treści zwykle nieograniczona (aplikacja), dla stron marketingowych 1280px.

## 5. Elewacja

| Poziom | Jak | Gdzie |
|---|---|---|
| 0 | `bg-base` | Panele |
| 1 | `surface-dark` | Karty |
| 2 | `surface-card` + `shadows.elevated` | Hover karty, dropdown, menu kontekstowe |
| 3 | `surface-dark` + `shadows.dialog` + overlay `rgba(0,0,0,.7)` | Modale |

Okładki zawsze mają cień `0 8px 24px rgba(0,0,0,.5)` — „unoszą się” nad tłem.

## 6. Komponenty

### Przyciski
- **Primary** — zielona pigułka, czarny tekst 16/700, `padding: 8px 32px`, min. wysokość 48px (duży) lub 32px (mały). Hover: `#1db954` + `scale(1.04)`. Active: `scale(0.96)`.
- **Secondary** — przezroczysty, 1px `border-strong`, biały tekst. Hover: obramowanie białe, `scale(1.04)`.
- **Tertiary / text** — bez tła, `text-secondary` → hover `text-base`.
- **Play** — zielone koło 48–56px z czarną ikoną. Na kartach pojawia się w prawym dolnym rogu okładki na hover (`opacity 0→1`, `translateY(8px→0)`, 200ms).
- **Ikonowe** — 32px, ikona 16–24px w `text-secondary`, hover biały; przełączniki aktywne (shuffle, repeat) w zielonym z kropką pod ikoną.

### Karta (album / playlista / artysta)
```
┌───────────────┐  padding 12px, radius 8px
│  [ okładka ]  │  okładka 1:1, radius 6px (artysta: koło)
│           (▶) │  przycisk play na hover
│ Tytuł         │  14–16/700, biały, 1 linia
│ Opis artysty  │  14/400, #b3b3b3, 2 linie
└───────────────┘  tło: transparent → hover #181818/#252525
```

### Wiersz utworu (lista)
Kolumny: `# | Tytuł (miniatura 40px + tytuł + artysta) | Album | Data dodania | ♡ | Czas | …`
- Wysokość 56px, padding `8px 16px`, radius 4px, hover `surface-card-alt`.
- Na hover numer zamienia się w ikonę play, pojawiają się ♡ i „…”.
- Aktywnie grany utwór: tytuł i numer (ikona equalizera) w `brand-green`.
- **Utwór niedostępny (zmiana 23.11.2026):** **nie** przyciemniamy wiersza przez `opacity: 0.4` — tekst przy 40% krycia ma na `#121212` kontrast około 2.4–3.8:1 i nie spełnia WCAG AA, a w tej aplikacji niedostępne utwory są główną treścią. Zamiast tego: tytuł, wykonawca i metadane w `text-secondary` (`#b3b3b3`), miniatura okładki z `filter: grayscale(1)`, etykieta tekstowa „Niedostępny” (badge 14/700, `text-negative` na `surface-mid`, radius pill) obok tytułu, bez hovera play. Na playliście, którą można edytować, po prawej przycisk „Zamień” w pełnym kolorze jako **Secondary**, zawsze widoczny, nie tylko na hover (wniosek W1 z testów) (nie zielony — na jednej playliście może być kilka takich przycisków). Niedostępność jest rozpoznawalna nie tylko kolorem (etykieta + przycisk).
- Nagłówek tabeli: 12–14/400 `text-secondary`, separator 1px `rgba(255,255,255,.1)`, przyklejony (sticky) przy scrollu.

### Pasek akcji strony (pod nagłówkiem)
Duży zielony play (56px) · shuffle · ♡/zapis · „…” · po prawej przełącznik widoku listy. Odstęp 24–32px.

### Wyszukiwarka
Pigułka `surface-mid`, wysokość 48px, ikona lupy 24px po lewej (padding-left 48px), hover tło `#2a2a2a` + obramowanie `border-default`, focus: 2px białe obramowanie.

### Chipy / filtry
Pigułki 32px, `surface-mid`, tekst 16/400 biały. Aktywny: białe tło, czarny tekst. Używane nad biblioteką („Playlisty”, „Artyści”, „Albumy”).

### Menu kontekstowe / dropdown
`surface-card`, radius 4px, padding 4px, cień elevated. Pozycje 44px, 16/400, hover `rgba(255,255,255,.1)`. Separator 1px `rgba(255,255,255,.1)`.

### Dialog
Szerokość 420–540px, `surface-dark`, radius 8px, padding 24–32px, tytuł 24/700, akcje wyrównane do prawej (secondary + primary).

### Toast
Na dole ekranu nad odtwarzaczem, `text-info` (`#539df5`) jako tło lub biały z czarnym tekstem, radius 8px, 16/400, znika po ~3 s. W Spotify tools: tylko komunikaty o sukcesie („Zapisano. Utwór został zastąpiony.”), biały z czarnym tekstem, `role="status"`. Błędy nie są toastami (sekcja 13).

### Pasek postępu / suwak
Tor 4px `#4d4d4d`, wypełnienie białe; na hover wypełnienie zielone i pojawia się biała kropka 12px. Czas obok w 14/400 tabular-nums.

### Skeleton / ładowanie
Prostokąty w `surface-mid` z animacją pulsowania opacity (0.5↔1, 1.5 s). Brak spinnerów w treści.

## 7. Ikonografia
Ikony liniowe/wypełnione o grubości 1.5–2px, siatka 16/24px, kolor dziedziczony (`currentColor`). Stany aktywne często zmieniają ikonę z konturowej na wypełnioną (np. ♡ → ♥ w zielonym). Własny produkt: **Lucide** lub **Phosphor**.

## 8. Ruch
- Zmiany tła/koloru na hover: 100 ms ease-out.
- Pojawianie się elementów (play na karcie, „…”): 200 ms.
- Przyciski: `scale(1.04)` hover / `scale(0.96)` active.
- Brak efektownych przejść stron — treść podmienia się natychmiast, nagłówek zmienia gradient płynnie (~300 ms).
- Respektuj `prefers-reduced-motion` (wyłącz skalowanie i translacje).

## 9. Responsywność
| Breakpoint | Zachowanie |
|---|---|
| ≥ 1280px | 3 panele, siatka 5–7 kart |
| 768–1279px | Biblioteka zwinięta do ikon (72px), panel prawy ukryty |
| < 768px | Jeden widok, dolna nawigacja (Home · Szukaj · Biblioteka), mini-odtwarzacz nad nią, karty w poziomych karuzelach, nagłówek `hero` 32px |

Cele dotykowe min. 44×44px.

## 10. Zmienne CSS (gotowe do wklejenia)
```css
:root {
  --color-accent: #1ed760;        /* DEC-21, 28.11.2026: zieleń z logo Spotify, używana wprost */
  --color-accent-hover: #1db954;  /* DEC-21, 28.11.2026: hover akcentu */
  --color-on-accent: #000;
  --color-bg: #121212;
  --color-bg-outer: #000;
  --color-surface-1: #181818;
  --color-surface-2: #1f1f1f;
  --color-surface-3: #252525;
  --color-text: #fff;
  --color-text-subdued: #b3b3b3;
  --color-border: #4d4d4d;
  --color-border-strong: #7c7c7c;
  --color-negative: #f3727f;
  --color-warning: #ffa42b;
  --color-info: #539df5;

  --font-body: Inter, "Helvetica Neue", Arial, sans-serif;
  --text-body: 16px;   /* wiersze, przyciski, nawigacja, komunikaty */
  --text-meta: 14px;   /* tylko drugorzędne metadane */

  --radius-xs: 4px;
  --radius-sm: 6px;
  --radius-md: 8px;
  --radius-pill: 500px;

  --space-1: 4px;  --space-2: 8px;  --space-3: 12px;
  --space-4: 16px; --space-6: 24px; --space-8: 32px;

  --shadow-elevated: 0 8px 8px rgba(0,0,0,.3);
  --shadow-dialog: 0 8px 24px rgba(0,0,0,.5);
  --ease-fast: 100ms ease-out;
}
```

## 11. Uwagi prawne i dla aplikacji zewnętrznych
- Logo, nazwa „Spotify”, kroje SpotifyMix/Circular i ikony marki są zastrzeżone. Aplikacja korzystająca z Web API **nie może udawać** oficjalnego produktu Spotify — używaj własnej nazwy i logo, a zielonego akcentu najlepiej nie w identycznym odcieniu jak logo (np. przesunięcie do `#1fdf64` / innego akcentu) albo trzymaj go tylko dla akcji. **Spotify tools (DEC-21, 28.11.2026):** właściciel wybrał odcień identyczny z logo (`#1ed760`), więc warunek „nie udawać produktu Spotify” spełniamy wyłącznie własną nazwą i własnym logo oraz użyciem zieleni tylko dla działań — do sprawdzenia przy publikacji (F08).
- Jeśli wyświetlasz treści ze Spotify (okładki, metadane), stosuj się do [Spotify Developer Design Guidelines](https://developer.spotify.com/documentation/design): atrybucja logo Spotify przy treściach, okładki bez przycinania i nakładek, link „Otwórz w Spotify”.

## 12. Znane luki
- Wartości odczytane z produkcyjnego web playera i opracowań zewnętrznych — Spotify nie publikuje oficjalnie tokenów Encore.
- Brak trybu jasnego (Spotify web nie ma go z założenia).
- Skala odstępów w produkcji jest nieregularna (1, 3, 5, 6, 14, 15px); tutaj uproszczona do siatki 4/8px.
- Wzorzec pochodzi z odtwarzacza muzyki; elementy specyficzne dla Spotify tools opisuje sekcja 13.

## 13. Komponenty Spotify tools (dodane 23.11.2026)
Elementy, których nie ma w odtwarzaczu Spotify, a wymaga ich specyfikacja (`SPEC.md`, sekcje 5, 9 i karty F01–F09). Teksty komunikatów są w kartach funkcji; tu jest tylko wygląd.

### Ścieżka nawigacji (W2)
- Na górze każdego ekranu, przyklejona przy przewijaniu (`position: sticky; top: 0`), tło `bg-base`, wysokość 48px, padding `0 24px`.
- Poziomy oddzielone znakiem „›” w `text-secondary`, odstęp 8px.
- Poziomy wcześniejsze: link 16/400 `text-secondary`, hover `text-base` z podkreśleniem, widoczny fokus (2px białe obramowanie, radius 4px).
- Bieżący poziom: 16/700 `text-base`, nieklikalny, `aria-current="page"`. Całość w `<nav aria-label="Ścieżka nawigacji">`.
- Długie nazwy playlist skracane z `text-overflow: ellipsis` (maks. 240px na poziom), pełna nazwa w `title`.

### Przycisk „Utwory niedostępne” z licznikiem (E1)
- Primary (jedyne zielone działanie na E1), duży 48px, tekst „Utwory niedostępne”.
- Licznik w przycisku po prawej: pigułka min. 28×28px, tło `#000`, tekst biały 16/700 `tabular-nums`, radius pill.
- Dostępna nazwa przycisku zawiera liczbę, np. „Utwory niedostępne: 13”. Przy 0 licznik pokazuje „0”, przycisk działa (prowadzi do stanu pustego E3).
- Po udanej zamianie liczba zmienia się bez animacji liczenia; przy `prefers-reduced-motion` bez żadnego ruchu.

### Komunikat w treści (ostrzeżenie, informacja, błąd)
Jeden komponent w trzech wariantach, wyświetlany w treści ekranu (nie jako toast), nad elementem, którego dotyczy.
- Wygląd: tło `surface-dark`, lewa krawędź 4px w kolorze wariantu, ikona 20px w kolorze wariantu, tekst 16/400 `text-base`, radius 8px, padding `12px 16px`, odstęp 16px od listy.
- **Ostrzeżenie** (`text-warning`): „Nie znaleźliśmy innych wersji tego wykonawcy…” nad listą wersji na E4. `role="status"`.
- **Informacja** (`text-info`): „Odsłuch w aplikacji wymaga konta Spotify Premium.” i „W Polubionych utworach nowa wersja pojawi się na górze listy.” nad listą wersji na E4. `role="status"`.
- **Błąd** (`text-negative`): błąd zapisu na E4 nad przyciskami „Zapisz” / „Anuluj”; błędy logowania na E0; brak połączenia i błąd wczytywania na E1. `role="alert"`. Opcjonalny przycisk Secondary „Spróbuj ponownie” po prawej.
- Fokus nie jest przenoszony na komunikat; wybór na E4 zostaje zaznaczony.

### Postęp wczytywania (E1)
- Nad siatką playlist: tekst „Sprawdzono 12 z 40 playlist” 16/400 `text-secondary` z `tabular-nums` i pasek postępu pod nim.
- Pasek: tor 4px `border-default` (`#4d4d4d`), wypełnienie białe (nie zielone — to nie jest działanie), radius pill, `role="progressbar"` z `aria-valuenow` i `aria-valuemax`.
- Playlisty jeszcze niewczytane jako skeleton kart (sekcja 6), bez spinnerów.

### Ekran logowania (E0)
- Jedna kolumna wyśrodkowana w pionie i poziomie, maks. szerokość 420px, tło `bg-base`, odstępy 24px.
- Kolejno: własne logo aplikacji (nie logo Spotify), nazwa aplikacji w `title-large`, jedno zdanie opisu 16/400 `text-secondary`, przycisk Primary „Zaloguj przez Spotify” (duży 48px, pełna szerokość kolumny), informacja o danych 16/400 `text-secondary`.
- Na dole kolumny dopisek „Nieoficjalne narzędzie, niezwiązane ze Spotify” 14/400 `text-secondary`; ten sam dopisek w stopce pozostałych ekranów.
- Błędy logowania jako komunikat w treści (wariant błąd) nad przyciskiem.

### Błąd zapisu (E4)
- Komunikat w treści, wariant błąd, nad przyciskami „Zapisz” / „Anuluj”.
- Podczas zapisu przycisk „Zapisz” pokazuje „Zapisywanie…” i jest nieaktywny (`aria-disabled`, krycie przycisku 0.6 — dotyczy tylko stanu chwilowego, nie treści).
- Po błędzie „Zapisz” wraca do stanu aktywnego, zaznaczona wersja zostaje zaznaczona.

### Sesja wygasła
- Dialog (sekcja 6) nad bieżącym ekranem: tytuł 24/700 „Sesja wygasła”, tekst 16/400, jeden przycisk Primary „Zaloguj się ponownie”.
- Dialog nie zamyka się kliknięciem w tło ani klawiszem Esc (bez ponownego logowania nie da się kontynuować); fokus na przycisku po otwarciu.

### Informacja „Odsłuch wymaga konta Premium” (E4)
- Komunikat w treści, wariant informacja, nad listą wersji.
- Przyciski ▶ przy wersjach nieaktywne: ikona w `border-strong` (`#7c7c7c`), bez hovera, `aria-disabled="true"`, `aria-describedby` wskazuje na komunikat.
- Album i rok przy każdej wersji pozostają w pełni czytelne (`small`, `text-secondary`), bo bez odsłuchu są głównym sposobem rozróżnienia wersji.

### Wiersz wersji na E4 (wg prototypu v5, 28.11.2026)
Wzór: `prototyp/prototyp_v5.html` (zakładka „Wybierz zamiennik”) i `prototyp/s1.png`.
- Kolumny: ▶ (44px) | tytuł 16/400 `text-base` nad wykonawcą 14/400 `text-subdued` | album 16/400 `text-subdued` | rok 14px | stan (min. 150px). Wysokość min. 56px, zaokrąglenie 8px, hover `surface-2`.
- Cały wiersz wybiera wersję. Wybrany: tło `surface-3` i **zielona ramka 2px** (`inset 0 0 0 2px accent`), w kolumnie stanu „✓ Wybrano” 14/700 w akcencie. Wybór innego wiersza przenosi ramkę. Pod spodem pole `radio` schowane wizualnie — fokus z klawiatury pokazuje biała obwódka 2px całego wiersza.
- Kolumna stanu, od najważniejszego: błąd odtwarzania (`negative`, `role="alert"`) › „Wstrzymano” › „Odtwarzanie…” (14/700 w akcencie) › „✓ Wybrano”.
- ▶: koło 44px, tło `surface-3`, ikona biała. Grająca albo wstrzymana wersja: **zielone koło** z czarną ikoną (pauza, gdy gra; ▶, gdy wstrzymana). Nazwa dostępna: „Odsłuchaj / Pauza / Wznów: [tytuł], [album]”.
- Bez Premium albo bez uprawnień: ikona w `border-strong`, tło `surface-2`, bez hovera, `aria-disabled`, `aria-describedby` na informację nad listą.
- Bez linku „PLAY ON SPOTIFY” (plan D37f). Atrybucją E4 jest logo w stopce.
- Telefon (<720px): ▶ | tytuł z wykonawcą | rok, stan w drugim rzędzie, album schowany.

### Informacja „zaloguj się ponownie” (E4)
- Komunikat w treści, wariant informacja, nad listą wersji, z przyciskiem drugorzędnym „Zaloguj ponownie”. Pokazuje się, gdy konto ma Premium, ale sesja nie ma uprawnień do odtwarzania (zalogowana przed kartą F07).

### Pasek odtwarzacza (E4, wg prototypu v5)
- Przyklejony do dołu okna, pełna szerokość, min. 88px, tło `bg-base` (`#121212`), górna krawędź 1px `rgba(255,255,255,.1)`. Trzy kolumny 1 : 2 : 1.
- Lewa: tytuł i „wykonawca · album · rok”, oba 14px (prototyp ma 12px; tu obowiązuje „nic poniżej 14 px” z sekcji 3), z wielokropkiem.
- Środek: ⟲10 i 10⟳ (przezroczyste, 14/700 `text-subdued`, hover biały), między nimi pauza/wznów — białe koło 44px z czarną ikoną. Pod spodem suwak z czasem po obu stronach (`m:ss`, cyfry tabelaryczne). Suwak: tor 4px `border`, wypełnienie białe; hover i fokus — wypełnienie w akcencie i biała kropka 12px. Przewijanie nieaktywne (40% krycia), dopóki dźwięk nie ruszy.
- Prawa: „Nieoficjalne narzędzie, niezwiązane ze Spotify” 14px `text-subdued` i ■ (koło 44px, przezroczyste, hover biały) — zatrzymuje i zamyka pasek.
- Treść ekranu dostaje `padding-bottom: 128px` (telefon: 180px), żeby „Zapisz” i stopka nie schowały się pod paskiem. Telefon: dwa rzędy (opis + ■, pod spodem sterowanie), dopisek schowany.
