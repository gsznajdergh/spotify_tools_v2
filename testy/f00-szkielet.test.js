/**
 * Szkielet aplikacji — podkładka pod F00-KA1, które sprawdza się ręcznie.
 *
 * Test nie potrzebuje przeglądarki: widoki zwracają HTML jako tekst.
 *
 * Zmiana z 25.11.2026 (sesja F02): F00-KA1 mówi teraz o 5 kafelkach, bo E1
 * pokazuje tylko playlisty do edycji — cudza obserwowana zniknęła z ekranu
 * (A2, `docs/plan.md` 2.16). Spotify nadal zwraca ją w `GET /me/playlists`,
 * więc pierwszy test sprawdza oba stany: pełną listę z atrapy i to, co po
 * odfiltrowaniu trafia na ekran.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { wlaczAtrape } from '../src/atrapa/fetch.js';
import { ustawToken, zapomnijToken } from '../src/spotify/zapytania.js';
import { wczytajPlaylistyDoSzkieletu } from '../src/main.js';
import { wczytajPlaylisty } from '../src/spotify/playlisty.js';
import { widokE1, liczbaUtworow } from '../src/widoki/e1.js';
import { widokE0 } from '../src/widoki/e0.js';

describe('F00-KA1 · E1 pokazuje 5 kafelków playlist do edycji w trybie atrapy', () => {
  let atrapa;

  beforeEach(() => {
    atrapa = wlaczAtrape({ uzytkownik: 'uzytkownik-a' });
    ustawToken('atrapa-token-dostepu');
  });

  afterEach(() => {
    atrapa.wylacz();
    zapomnijToken();
  });

  it('z 6 playlist konta na E1 trafia 5 — tylko te do edycji (A2)', async () => {
    const pelna = (await wczytajPlaylistyDoSzkieletu()).playlisty;
    expect(pelna).toHaveLength(6);
    expect(pelna.filter((p) => !p.mozliwaEdycja)).toHaveLength(1);

    const naEkranie = await wczytajPlaylisty();
    expect(naEkranie).toHaveLength(5);
    expect(naEkranie.every((p) => p.mozliwaEdycja)).toBe(true);
  });

  it('rysuje 5 kafelków z nazwami playlist', async () => {
    const playlisty = await wczytajPlaylisty();
    const html = widokE1({ playlisty });
    expect((html.match(/data-playlista="/g) ?? [])).toHaveLength(5);
    for (const nazwa of ['Poranek', 'Trening', 'Wieczór', 'Podróże', 'Skupienie']) {
      expect(html).toContain(nazwa);
    }
    expect(html).not.toContain('Playlista innej osoby');
  });

  it('cudza playlista dostaje dopisek z A2 — widok musi to umieć', () => {
    // Na E1 takiej playlisty już nie ma, ale widok nie może się na niej wywrócić.
    const html = widokE1({
      playlisty: [{ id: 'pl-cudza', nazwa: 'Mgła i beton', liczbaUtworow: null, mozliwaEdycja: false }],
    });
    expect(html).toContain('Playlista innej osoby — nie można jej sprawdzić');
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
