/**
 * Szkielet aplikacji — podkładka pod F00-KA1, które sprawdza się ręcznie.
 *
 * Test nie potrzebuje przeglądarki: widoki zwracają HTML jako tekst.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { wlaczAtrape } from '../src/atrapa/fetch.js';
import { ustawToken, zapomnijToken } from '../src/spotify/zapytania.js';
import { wczytajPlaylistyDoSzkieletu } from '../src/main.js';
import { widokE1, liczbaUtworow } from '../src/widoki/e1.js';
import { widokE0 } from '../src/widoki/e0.js';

describe('F00-KA1 · E1 pokazuje 6 kafelków playlist w trybie atrapy', () => {
  let atrapa;

  beforeEach(() => {
    atrapa = wlaczAtrape({ uzytkownik: 'uzytkownik-a' });
    ustawToken('atrapa-token-dostepu');
  });

  afterEach(() => {
    atrapa.wylacz();
    zapomnijToken();
  });

  it('wczytuje 6 playlist: 5 do edycji i 1 cudzą', async () => {
    const { playlisty } = await wczytajPlaylistyDoSzkieletu();
    expect(playlisty).toHaveLength(6);
    expect(playlisty.filter((p) => p.mozliwaEdycja)).toHaveLength(5);
    expect(playlisty.filter((p) => !p.mozliwaEdycja)).toHaveLength(1);
  });

  it('rysuje 6 kafelków z nazwami playlist', async () => {
    const { playlisty } = await wczytajPlaylistyDoSzkieletu();
    const html = widokE1({ playlisty });
    expect((html.match(/data-playlista="/g) ?? [])).toHaveLength(6);
    for (const nazwa of ['Poranek', 'Trening', 'Wieczór', 'Podróże', 'Skupienie']) {
      expect(html).toContain(nazwa);
    }
  });

  it('cudza playlista ma dopisek zamiast liczby utworów (A2)', async () => {
    const { playlisty } = await wczytajPlaylistyDoSzkieletu();
    const cudza = playlisty.find((p) => !p.mozliwaEdycja);
    expect(cudza.liczbaUtworow).toBeNull();
    expect(widokE1({ playlisty })).toContain('Playlista innej osoby — nie można jej sprawdzić');
  });

  it('własne playlisty pokazują liczbę utworów w poprawnej odmianie', () => {
    expect(liczbaUtworow(1)).toBe('1 utwór');
    expect(liczbaUtworow(3)).toBe('3 utwory');
    expect(liczbaUtworow(12)).toBe('12 utworów');
    expect(liczbaUtworow(25)).toBe('25 utworów');
  });
});

describe('Szkielet · E0 i dopisek wymagany przez A16', () => {
  it('E0 ma przycisk logowania i dopisek o nieoficjalnym narzędziu', () => {
    const html = widokE0();
    expect(html).toContain('Zaloguj przez Spotify');
    expect(html).toContain('Nieoficjalne narzędzie, niezwiązane ze Spotify');
  });

  it('E1 też ma dopisek w stopce (A16)', () => {
    expect(widokE1({ playlisty: [] })).toContain('Nieoficjalne narzędzie, niezwiązane ze Spotify');
  });

  it('E0 potrafi pokazać błąd jako komunikat w treści', () => {
    const html = widokE0({ blad: 'Brak połączenia ze Spotify. Sprawdź internet i spróbuj ponownie.' });
    expect(html).toContain('komunikat--blad');
    expect(html).toContain('role="alert"');
  });
});
