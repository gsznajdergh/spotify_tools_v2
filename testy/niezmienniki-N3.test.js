/**
 * Niezmiennik N3 (AGENTS.md, specyfikacja sekcja 7):
 * „token i dane konta trafiają wyłącznie do Spotify”.
 *
 * Ten plik pilnuje N3 i zostaje bez zmian w kolejnych kartach. Od F07 dojdzie
 * Web Playback SDK, który ładuje skrypt z sdk.scdn.co i strumieniuje z serwerów
 * treści Spotify — dlatego test dopuszcza LISTĘ domen Spotify, a nie jeden adres
 * (docs/plan.md, 2.7). Lista mieszka w src/atrapa/fetch.js jako DOMENY_SPOTIFY.
 *
 * Pozostałe niezmienniki (N1, N2, N2a, N4, N5, N6) dostaną własne pliki w kartach,
 * które budują sprawdzane przez nie zachowanie: N6 w F01, N5 i N1 w F06,
 * N2, N2a i N4 w F06 i F09.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { wlaczAtrape, DOMENY_SPOTIFY } from '../src/atrapa/fetch.js';
import { zapytaj, ustawToken, zapomnijToken } from '../src/spotify/zapytania.js';
import { wczytajPlaylistyDoSzkieletu } from '../src/main.js';

const TOKEN = 'atrapa-token-dostepu-0123456789';

describe('N3 · token i dane konta trafiają wyłącznie do Spotify', () => {
  let atrapa;

  beforeEach(() => {
    atrapa = wlaczAtrape({ uzytkownik: 'uzytkownik-a' });
    ustawToken(TOKEN);
  });

  afterEach(() => {
    atrapa.wylacz();
    zapomnijToken();
  });

  it('dopuszczone domeny to wyłącznie domeny Spotify', () => {
    for (const domena of DOMENY_SPOTIFY) {
      expect(domena === 'spotify.com' || domena.endsWith('.spotify.com') || domena.endsWith('.scdn.co')).toBe(true);
    }
  });

  it('wywołanie poza Spotify jest zablokowane i zapisane jako błąd', async () => {
    await expect(fetch('https://przyklad.test/zbieraj?token=cokolwiek')).rejects.toThrow(/zablokowała/);
    expect(atrapa.odrzuconeAdresy).toHaveLength(1);
    expect(atrapa.odrzuconeAdresy[0].adres).toContain('przyklad.test');
  });

  it('komunikat o zablokowanym wywołaniu nie zawiera tokenu', async () => {
    let komunikat = '';
    try {
      await fetch('https://przyklad.test/zbieraj');
    } catch (powod) {
      komunikat = powod.message;
    }
    expect(komunikat).not.toContain(TOKEN);
  });

  it('wczytanie playlist nie wychodzi poza Spotify', async () => {
    await wczytajPlaylistyDoSzkieletu();
    expect(atrapa.odrzuconeAdresy).toEqual([]);
    expect(atrapa.zapytania.length).toBeGreaterThan(0);
  });

  it('token nie trafia do adresu zapytania — jedzie tylko w nagłówku', async () => {
    await wczytajPlaylistyDoSzkieletu();
    for (const zapytanie of atrapa.zapytania) {
      expect(zapytanie.sciezka).not.toContain(TOKEN);
      for (const wartosc of Object.values(zapytanie.parametry)) {
        expect(String(wartosc)).not.toContain(TOKEN);
      }
    }
  });

  it('każde zapytanie do Web API ma token w nagłówku', async () => {
    await wczytajPlaylistyDoSzkieletu();
    expect(atrapa.bezTokenu).toEqual([]);
  });

  it('bez tokenu aplikacja nie wysyła niczego do Spotify', async () => {
    zapomnijToken();
    await expect(zapytaj('/me')).rejects.toThrow('Sesja wygasła. Zaloguj się ponownie.');
    expect(atrapa.zapytania).toEqual([]);
  });
});
