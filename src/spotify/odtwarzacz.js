/**
 * Odsłuch wersji na E4 (karta F07; docs/plan.md sekcje 2.7 i 3, decyzja D36f).
 *
 * Odtwarza Web Playback SDK — tak jak prototyp `prototyp/prototyp_v5.html`,
 * który właściciel wskazał 28.11.2026 jako wzór wyglądu i działania. SDK
 * tworzy w przeglądarce urządzenie Spotify Connect; aplikacja każe Spotify
 * odtworzyć na nim wybrany utwór (`PUT /me/player/play?device_id=…`), a potem
 * steruje nim sama: pauza i wznowienie, przewijanie o ±10 s i suwakiem.
 * Pasek odtwarzacza rysuje widok E4 (`src/widoki/e4.js`) z tego stanu.
 *
 * Wymagania (plan 2.7, D17): konto Premium (czytane z `GET /me`) oraz
 * uprawnienia `streaming` i `user-modify-playback-state`. Sesja sprzed karty
 * F07 ich nie ma — wtedy E4 prosi o ponowne logowanie.
 *
 * Silnik jest wymienny: w zwykłym wydaniu `silnikSdk`, w trybie atrapy
 * i w testach `silnikNaAtrapie` nad atrapą odtwarzacza z karty F00. Moduł
 * sam nie tworzy tekstów dla użytkownika — rzuca nazwanymi błędami, a treść
 * dobiera widok. Niczego nie zapisuje na playliście (N1); polecenie
 * odtworzenia zmienia tylko to, co gra, nie dane użytkownika.
 */

/** Skrypt SDK. Domena `sdk.scdn.co` jest na liście dopuszczonej w N3. */
export const ADRES_SKRYPTU_SDK = 'https://sdk.scdn.co/spotify-player.js';

/** Nazwa urządzenia, którą użytkownik zobaczy w swoich aplikacjach Spotify. */
export const NAZWA_URZADZENIA = 'Spotify tools';

/** Ile czekamy na gotowość SDK, zanim uznamy to za błąd odtwarzania. */
const CZAS_NA_SDK = 15000;

/** Skok przycisków ⟲10 i 10⟳ (prototyp v5). */
export const SKOK_PRZEWIJANIA_MS = 10000;

/**
 * Pauza bliżej końca niż ten zapas albo na pozycji 0 to koniec utworu,
 * a nie pauza użytkownika (prototyp v5, `player_state_changed`).
 */
const ZAPAS_KONCA_MS = 1500;

/** Ile razy ponawiamy „odtwórz”, gdy Spotify jeszcze nie widzi nowego urządzenia (404). */
const PONOWIENIA_URZADZENIA = 2;
const PRZERWA_URZADZENIA_MS = 700;

/**
 * Przyczyna błędu odtwarzania do konsoli przeglądarki (F12) — żeby właściciel
 * mógł powiedzieć, co poszło nie tak (28.11.2026). Bez tokenu i bez danych
 * konta: tylko nazwa błędu, komunikat SDK i kod odpowiedzi (N3).
 */
export function opisPrzyczyny(powod) {
  if (!powod) return 'nieznana przyczyna';
  if (typeof powod === 'string') return powod;
  const czesci = [powod.name, powod.message];
  if (powod.status) czesci.push(`kod ${powod.status}`);
  return czesci.filter(Boolean).join(' · ');
}

function zglosWKonsoli(powod) {
  if (typeof console === 'undefined' || typeof window === 'undefined') return;
  console.warn('[Spotify tools] Odsłuch nie zadziałał:', opisPrzyczyny(powod));
}

/** Odsłuch bez Premium (A14). Nie powinien się zdarzyć: ▶ jest wtedy nieaktywne. */
export class BladBrakuPremium extends Error {
  constructor() {
    super('Odsłuch wymaga konta Premium.');
    this.name = 'BladBrakuPremium';
  }
}

/** Sesja bez `streaming` / `user-modify-playback-state` — trzeba zalogować się ponownie. */
export class BladBrakuUprawnien extends Error {
  constructor() {
    super('Brak uprawnień do odtwarzania.');
    this.name = 'BladBrakuUprawnien';
  }
}

/** Odtwarzacz nie zagrał (F07-KA5). Przeglądarka bez obsługi SDK też tu trafia. */
export class BladOdtwarzania extends Error {
  constructor(przyczyna = null) {
    super('Nie udało się odtworzyć wersji.');
    this.name = 'BladOdtwarzania';
    this.przyczyna = przyczyna;
  }
}

// ---------------------------------------------------------------------------
// Stan odsłuchu
// ---------------------------------------------------------------------------

/**
 * Stan dla widoku.
 *
 * - `adresUtworu` — wersja, której dotyczy odsłuch (wiersz i pasek);
 * - `odtwarza` — trwa odsłuch tej wersji: gra albo jest wstrzymana;
 * - `wstrzymany` — użytkownik (albo inne urządzenie) wstrzymał odtwarzanie;
 * - `wystartowal` — dźwięk już ruszył; do tego czasu przewijanie jest nieaktywne;
 * - `pozycjaMs`, `dlugoscMs` — do suwaka i czasów na pasku;
 * - `przewijanie` — użytkownik przeciąga suwak; pozycji z odtwarzacza nie
 *   wpisujemy wtedy w pasek, żeby suwak nie uciekał spod palca;
 * - `blad` — błąd dotyczy zawsze konkretnego wiersza (F07-KA5).
 */
const stan = {
  adresUtworu: null,
  odtwarza: false,
  wstrzymany: false,
  wystartowal: false,
  pozycjaMs: 0,
  dlugoscMs: 0,
  przewijanie: false,
  blad: null,
};

let silnik = null;
let sluchacz = null;
let tworzSilnik = null;

/**
 * Podstawia silnik odtwarzania.
 *
 * Tryb atrapy i testy wstawiają tu `silnikNaAtrapie(...)`; w zwykłym wydaniu
 * `main.js` podaje fabrykę (`ustawFabrykeSilnika`), a silnik powstaje przy
 * pierwszym ▶ — wcześniej nie ma po co ładować SDK.
 */
export function ustawSilnikOdsluchu(nowy = null) {
  silnik = nowy;
  zapomnijOdsluch();
  silnik?.na?.(obsluzZdarzenie);
}

/** Fabryka silnika na pierwsze ▶ (zwykłe wydanie: `silnikSdk`). */
export function ustawFabrykeSilnika(fabryka = null) {
  tworzSilnik = fabryka;
}

/** Czy silnik jest już podstawiony — `main.js` nie podstawia atrapy dwa razy. */
export function czySilnikPodstawiony() {
  return silnik !== null;
}

/**
 * Funkcja wołana po każdej zmianie stanu, która nie wyszła z kliknięcia:
 * dźwięk ruszył, utwór się skończył, inne urządzenie wstrzymało, błąd SDK.
 * `main.js` odrysowuje wtedy E4.
 */
export function ustawSluchaczaOdsluchu(funkcja = null) {
  sluchacz = funkcja;
}

/** Stan dla widoku E4. Kopia, żeby widok nie mógł go zmienić. */
export function stanOdsluchu() {
  return { ...stan };
}

/** Czyści stan odsłuchu — bez dotykania silnika. */
export function zapomnijOdsluch() {
  stan.adresUtworu = null;
  stan.odtwarza = false;
  stan.wstrzymany = false;
  stan.wystartowal = false;
  stan.pozycjaMs = 0;
  stan.dlugoscMs = 0;
  stan.przewijanie = false;
  stan.blad = null;
}

/** Czy konto pozwala na odsłuch (A14): Premium z `GET /me`. */
export function czyOdsluchMozliwy(konto = null) {
  return konto?.premium === true;
}

function powiadom() {
  try {
    sluchacz?.(stanOdsluchu());
  } catch {
    // Błąd w rysowaniu nie może zatrzymać odtwarzacza.
  }
}

function uzywanySilnik() {
  if (!silnik && tworzSilnik) {
    silnik = tworzSilnik();
    silnik?.na?.(obsluzZdarzenie);
  }
  if (!silnik) throw new Error('Brak silnika odtwarzania.');
  return silnik;
}

/**
 * Zdarzenia od silnika (SDK: `player_state_changed` i błędy).
 *
 * Rozróżnia trzy pauzy, których SDK nie odróżnia: pauzę zleconą przez
 * użytkownika (stan już ją zna), koniec utworu (pozycja 0 albo ostatnie
 * 1,5 s) i pauzę z innego urządzenia — jak prototyp v5.
 */
function obsluzZdarzenie(zdarzenie) {
  if (!zdarzenie || !stan.odtwarza) return;

  if (zdarzenie.typ === 'blad') {
    zglosWKonsoli(zdarzenie.przyczyna);
    stan.blad = { adresUtworu: stan.adresUtworu, przyczyna: zdarzenie.przyczyna ?? null };
    stan.odtwarza = false;
    stan.wstrzymany = false;
    stan.wystartowal = false;
    stan.przewijanie = false;
    powiadom();
    return;
  }

  if (zdarzenie.typ !== 'zmiana') return;

  const { pozycjaMs = 0, dlugoscMs = 0, wstrzymany = false } = zdarzenie;
  if (!stan.przewijanie) stan.pozycjaMs = pozycjaMs;
  if (dlugoscMs) stan.dlugoscMs = dlugoscMs;

  if (!wstrzymany) {
    stan.wystartowal = true;
    stan.wstrzymany = false;
    powiadom();
    return;
  }

  if (!stan.wystartowal || stan.wstrzymany) {
    powiadom();
    return;
  }

  const koniec = pozycjaMs === 0 || (stan.dlugoscMs && pozycjaMs >= stan.dlugoscMs - ZAPAS_KONCA_MS);
  if (koniec) {
    zapomnijOdsluch();
  } else {
    stan.wstrzymany = true;
  }
  powiadom();
}

// ---------------------------------------------------------------------------
// Polecenia z E4
// ---------------------------------------------------------------------------

/**
 * ▶ przy wersji (karta F07, punkty 2–3).
 *
 * ▶ przy wersji, która już jest odsłuchiwana, to pauza albo wznowienie
 * (prototyp v5). ▶ przy innej wersji podmienia utwór na urządzeniu, więc
 * poprzednia wersja milknie sama — jednocześnie gra jedna. Stan ustawiamy
 * PRZED `await`, żeby przy szybkich kliknięciach na ekranie została wersja
 * kliknięta ostatnio.
 */
export async function odtworzWersje(adresUtworu, { konto = null, uprawnienia = true, dlugoscMs = 0 } = {}) {
  if (!adresUtworu) return stanOdsluchu();
  if (!czyOdsluchMozliwy(konto)) throw new BladBrakuPremium();
  if (!uprawnienia) throw new BladBrakuUprawnien();

  if (stan.odtwarza && stan.adresUtworu === adresUtworu) {
    await przelaczPauze();
    return stanOdsluchu();
  }

  zapomnijOdsluch();
  stan.adresUtworu = adresUtworu;
  stan.odtwarza = true;
  stan.dlugoscMs = dlugoscMs || 0;

  try {
    await uzywanySilnik().odtworz(adresUtworu, { dlugoscMs });
  } catch (powod) {
    // Błąd dotyczy tego wiersza; reszta E4 działa. Nie ponawiamy sami.
    zglosWKonsoli(powod);
    if (stan.adresUtworu === adresUtworu) {
      stan.odtwarza = false;
      stan.wystartowal = false;
      stan.blad = { adresUtworu, przyczyna: powod };
    }
    throw new BladOdtwarzania(powod);
  }

  return stanOdsluchu();
}

/** Pauza / wznowienie — przycisk na pasku i ▶ przy grającej wersji. */
export async function przelaczPauze() {
  if (!stan.odtwarza || !silnik) return stanOdsluchu();
  const doWstrzymania = !stan.wstrzymany;
  stan.wstrzymany = doWstrzymania;
  try {
    if (doWstrzymania) await silnik.wstrzymaj();
    else await silnik.wznow();
  } catch (powod) {
    const adres = stan.adresUtworu;
    zapomnijOdsluch();
    stan.blad = { adresUtworu: adres, przyczyna: powod };
    throw new BladOdtwarzania(powod);
  }
  return stanOdsluchu();
}

/** ⟲10 / 10⟳ — skok liczony od bieżącej pozycji odtwarzacza. */
export async function przewinO(roznicaMs) {
  if (!stan.odtwarza || !stan.wystartowal || !silnik) return stanOdsluchu();
  let biezaca = stan.pozycjaMs;
  try {
    const odczyt = await silnik.pozycja();
    if (odczyt && Number.isFinite(odczyt.pozycjaMs)) biezaca = odczyt.pozycjaMs;
  } catch {
    // Nie znamy pozycji z odtwarzacza — liczymy od ostatniej znanej.
  }
  return przewinDo(biezaca + roznicaMs);
}

/**
 * Przewinięcie na pozycję (suwak po puszczeniu, ⟲10, 10⟳).
 *
 * Nie dalej niż pół sekundy przed koniec: przewinięcie na sam koniec SDK
 * zgłasza jak koniec utworu i odsłuch by się zamknął.
 */
export async function przewinDo(pozycjaMs) {
  stan.przewijanie = false;
  if (!stan.odtwarza || !stan.wystartowal || !silnik) return stanOdsluchu();
  const gorna = Math.max(0, (stan.dlugoscMs || 0) - 500);
  const cel = Math.max(0, Math.min(Math.round(pozycjaMs), gorna));
  stan.pozycjaMs = cel;
  try {
    await silnik.przewin(cel);
  } catch {
    // Przewinięcie się nie udało — odtwarzanie trwa dalej z dotychczasowej pozycji.
  }
  return stanOdsluchu();
}

/** Użytkownik przeciąga suwak: pasek pokazuje podgląd, odtwarzacz czeka. */
export function zacznijPrzewijanie(pozycjaMs) {
  if (!stan.odtwarza || !stan.wystartowal) return stanOdsluchu();
  stan.przewijanie = true;
  stan.pozycjaMs = Math.max(0, Math.min(Math.round(pozycjaMs), stan.dlugoscMs || 0));
  return stanOdsluchu();
}

/**
 * Odczyt pozycji do paska — `main.js` woła go co pół sekundy, gdy gra.
 * Zwraca `null`, gdy nie ma czego odświeżać.
 */
export async function odswiezPozycje() {
  if (!stan.odtwarza || stan.wstrzymany || stan.przewijanie || !stan.wystartowal || !silnik) return null;
  try {
    const odczyt = await silnik.pozycja();
    if (!odczyt || !stan.odtwarza || stan.przewijanie) return null;
    stan.pozycjaMs = odczyt.pozycjaMs ?? stan.pozycjaMs;
    if (odczyt.dlugoscMs) stan.dlugoscMs = odczyt.dlugoscMs;
  } catch {
    return null;
  }
  return stanOdsluchu();
}

/**
 * Zatrzymuje odsłuch (■ na pasku, każde wyjście z E4 — F07-KA4).
 *
 * `rozlacz` odłącza też urządzenie SDK od Spotify — przy wylogowaniu, żeby
 * po poprzednim koncie nie zostało w przeglądarce nic (N6, A10). Gdy nic nie
 * gra, nie wysyłamy polecenia: wyjście z ekranu bez odsłuchu nie dotyka
 * odtwarzacza.
 */
export async function zatrzymajOdsluch({ rozlacz = false } = {}) {
  const bylCoZatrzymac = stan.odtwarza || stan.adresUtworu !== null || stan.blad !== null;
  const uzywany = silnik;
  zapomnijOdsluch();
  if (!uzywany) return;

  if (bylCoZatrzymac) {
    try {
      await uzywany.zatrzymaj();
    } catch {
      // Zatrzymania nie ponawiamy; stan i tak jest wyczyszczony.
    }
  }

  if (rozlacz && typeof uzywany.rozlacz === 'function') {
    try {
      uzywany.rozlacz();
    } catch {
      // Odłączenie się nie udało — przeładowanie strony i tak je zamknie.
    }
    // Następny ▶ zbuduje nowe urządzenie z tokenem nowego konta.
    if (tworzSilnik && silnik === uzywany) silnik = null;
  }
}

// ---------------------------------------------------------------------------
// Silnik: Web Playback SDK
// ---------------------------------------------------------------------------

/**
 * Silnik na Web Playback SDK.
 *
 * @param {object} opcje
 * @param {() => Promise<string|null>} opcje.dajToken — token dla SDK (`tokenDlaOdtwarzacza`)
 * @param {(idUrzadzenia: string, adresUtworu: string) => Promise<void>} opcje.odtworzNaUrzadzeniu
 *   — `PUT /me/player/play?device_id=…` przez warstwę zapytań
 */
export function silnikSdk({
  dajToken,
  odtworzNaUrzadzeniu,
  dokument = typeof document !== 'undefined' ? document : null,
  okno = typeof window !== 'undefined' ? window : null,
} = {}) {
  let odtwarzacz = null;
  let idUrzadzenia = null;
  let przygotowanie = null;
  let odbiorca = null;

  const zglos = (zdarzenie) => odbiorca?.(zdarzenie);

  function przygotuj() {
    if (przygotowanie) return przygotowanie;

    przygotowanie = new Promise((rozwiaz, odrzuc) => {
      if (!dokument || !okno) {
        odrzuc(new Error('Brak przeglądarki — SDK nie wystartuje.'));
        return;
      }

      const licznik = setTimeout(() => odrzuc(new Error('SDK nie odpowiedział.')), CZAS_NA_SDK);
      const porazka = (powod) => {
        clearTimeout(licznik);
        odrzuc(powod);
      };

      const zbuduj = () => {
        try {
          const nowy = new okno.Spotify.Player({
            name: NAZWA_URZADZENIA,
            volume: 0.8,
            getOAuthToken: (oddaj) => {
              Promise.resolve(dajToken?.()).then((t) => { if (t) oddaj(t); }).catch(() => {});
            },
          });

          // SDK podaje przy błędzie `{ message }` — przekazujemy go dalej,
          // żeby w konsoli było widać np. „Invalid token scopes”.
          for (const nazwa of ['initialization_error', 'authentication_error', 'account_error']) {
            nowy.addListener(nazwa, (szczegoly) => {
              const przyczyna = `${nazwa}${szczegoly?.message ? `: ${szczegoly.message}` : ''}`;
              porazka(new Error(przyczyna));
              zglos({ typ: 'blad', przyczyna });
            });
          }
          nowy.addListener('playback_error', (szczegoly) => zglos({
            typ: 'blad',
            przyczyna: `playback_error${szczegoly?.message ? `: ${szczegoly.message}` : ''}`,
          }));
          nowy.addListener('ready', ({ device_id: id }) => {
            clearTimeout(licznik);
            idUrzadzenia = id;
            rozwiaz(nowy);
          });
          nowy.addListener('player_state_changed', (s) => {
            // `null` przychodzi, gdy odtwarzanie przeszło na inne urządzenie.
            if (!s) return;
            zglos({ typ: 'zmiana', pozycjaMs: s.position ?? 0, dlugoscMs: s.duration ?? 0, wstrzymany: Boolean(s.paused) });
          });

          odtwarzacz = nowy;
          nowy.connect().then((ok) => { if (!ok) porazka(new Error('connect')); });
        } catch (powod) {
          porazka(powod);
        }
      };

      if (okno.Spotify?.Player) {
        zbuduj();
        return;
      }
      okno.onSpotifyWebPlaybackSDKReady = zbuduj;
      if (!dokument.querySelector(`script[src="${ADRES_SKRYPTU_SDK}"]`)) {
        const skrypt = dokument.createElement('script');
        skrypt.src = ADRES_SKRYPTU_SDK;
        skrypt.async = true;
        skrypt.onerror = () => {
          skrypt.remove();
          porazka(new Error('Nie wczytano SDK.'));
        };
        dokument.head.appendChild(skrypt);
      }
    }).catch((powod) => {
      // Następne ▶ ma prawo spróbować od nowa.
      przygotowanie = null;
      try { odtwarzacz?.disconnect(); } catch { /* nic */ }
      odtwarzacz = null;
      throw powod;
    });

    return przygotowanie;
  }

  return {
    na(funkcja) { odbiorca = funkcja; },
    async odtworz(adresUtworu) {
      await przygotuj();
      // Zaraz po `ready` Spotify bywa, że jeszcze nie zna nowego urządzenia
      // i odpowiada 404. Ponawiamy wtedy krótko — to nie jest ponawianie
      // błędu odtwarzania z F07-KA5, tylko czekanie na gotowość urządzenia.
      for (let proba = 0; ; proba += 1) {
        try {
          await odtworzNaUrzadzeniu(idUrzadzenia, adresUtworu);
          return;
        } catch (powod) {
          if (powod?.status !== 404 || proba >= PONOWIENIA_URZADZENIA) throw powod;
          await new Promise((r) => setTimeout(r, PRZERWA_URZADZENIA_MS));
        }
      }
    },
    async wstrzymaj() { await odtwarzacz?.pause(); },
    async wznow() { await odtwarzacz?.resume(); },
    async przewin(ms) { await odtwarzacz?.seek(ms); },
    async zatrzymaj() { await odtwarzacz?.pause(); },
    async pozycja() {
      const s = await odtwarzacz?.getCurrentState();
      return s ? { pozycjaMs: s.position, dlugoscMs: s.duration, wstrzymany: Boolean(s.paused) } : null;
    },
    rozlacz() {
      try { odtwarzacz?.disconnect(); } catch { /* nic */ }
      odtwarzacz = null;
      idUrzadzenia = null;
      przygotowanie = null;
    },
  };
}

// ---------------------------------------------------------------------------
// Silnik: atrapa (tryb atrapy i testy)
// ---------------------------------------------------------------------------

/**
 * Silnik nad atrapą odtwarzacza z karty F00 (`src/atrapa/odtwarzacz.js`).
 *
 * Atrapa F00 zna tylko „odtwórz” i „zatrzymaj” (i umie udać błąd) — tych
 * poleceń nie podmieniamy, więc to, co atrapa zapisała, dalej jest dowodem
 * w testach. Pauzę, przewijanie i pozycję symuluje ten silnik na zegarze,
 * żeby pasek w trybie atrapy działał jak prawdziwy. Każde polecenie trafia
 * do `dziennik`.
 *
 * @param {object} atrapa — wynik `utworzAtrapeOdtwarzacza()`
 * @param {object} [opcje]
 * @param {() => number} [opcje.zegar] — milisekundy; testy podają własny
 */
export function silnikNaAtrapie(atrapa, { zegar = () => Date.now() } = {}) {
  const dziennik = [];
  let odbiorca = null;
  let odsluch = null;

  const pozycjaTeraz = () => {
    if (!odsluch) return 0;
    const uplynelo = odsluch.wstrzymany ? 0 : zegar() - odsluch.od;
    return Math.min(odsluch.zPozycji + uplynelo, odsluch.dlugoscMs || Infinity);
  };

  const zglosStan = () => {
    if (!odsluch) return;
    odbiorca?.({ typ: 'zmiana', pozycjaMs: pozycjaTeraz(), dlugoscMs: odsluch.dlugoscMs, wstrzymany: odsluch.wstrzymany });
  };

  return {
    dziennik,
    na(funkcja) { odbiorca = funkcja; },
    async odtworz(adresUtworu, { dlugoscMs = 0 } = {}) {
      dziennik.push({ polecenie: 'odtworz', adresUtworu });
      await atrapa.odtworz(adresUtworu);
      odsluch = { adresUtworu, dlugoscMs, zPozycji: 0, od: zegar(), wstrzymany: false };
      // Prawdziwy SDK zgłasza start zdarzeniem — atrapa robi to samo.
      zglosStan();
    },
    async wstrzymaj() {
      dziennik.push({ polecenie: 'wstrzymaj' });
      if (!odsluch) return;
      odsluch.zPozycji = pozycjaTeraz();
      odsluch.wstrzymany = true;
    },
    async wznow() {
      dziennik.push({ polecenie: 'wznow' });
      if (!odsluch) return;
      odsluch.od = zegar();
      odsluch.wstrzymany = false;
    },
    async przewin(ms) {
      dziennik.push({ polecenie: 'przewin', pozycjaMs: ms });
      if (!odsluch) return;
      odsluch.zPozycji = ms;
      odsluch.od = zegar();
    },
    async zatrzymaj() {
      dziennik.push({ polecenie: 'zatrzymaj' });
      odsluch = null;
      await atrapa.zatrzymaj();
    },
    async pozycja() {
      if (!odsluch) return null;
      return { pozycjaMs: pozycjaTeraz(), dlugoscMs: odsluch.dlugoscMs, wstrzymany: odsluch.wstrzymany };
    },
    rozlacz() {
      dziennik.push({ polecenie: 'rozlacz' });
      odsluch = null;
    },
    /** Tylko testy: udaje zdarzenie z SDK (koniec utworu, pauza z telefonu). */
    zglos(zdarzenie) { odbiorca?.(zdarzenie); },
  };
}
