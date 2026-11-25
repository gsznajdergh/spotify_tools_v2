/**
 * F00-KA2 oraz blokady sekretów z karty F00, punkt 2.
 *
 * Testy sprawdzają konfigurację repozytorium, a nie kod aplikacji:
 * czy `.env` jest poza repozytorium, czy `.env.example` zostaje,
 * i czy narzędzie agenta ma dopisaną blokadę odczytu `.env`.
 */

import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const KORZEN = resolve(import.meta.dirname, '..');

/** Uruchamia git i zwraca kod wyjścia; 0 znaczy „plik jest ignorowany”. */
function czyIgnorowany(sciezka) {
  try {
    execFileSync('git', ['check-ignore', '--quiet', sciezka], { cwd: KORZEN, stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

describe('F00-KA2 · plik .env nie trafia do repozytorium', () => {
  it('git ignoruje .env', () => {
    expect(czyIgnorowany('.env')).toBe(true);
  });

  it('git ignoruje warianty .env.* (np. .env.local, .env.production)', () => {
    expect(czyIgnorowany('.env.local')).toBe(true);
    expect(czyIgnorowany('.env.production')).toBe(true);
  });

  it('git NIE ignoruje .env.example — ten plik ma zostać w repozytorium', () => {
    expect(czyIgnorowany('.env.example')).toBe(false);
  });

  it('gdy w folderze leży plik .env, git status go nie pokazuje', () => {
    const sciezka = resolve(KORZEN, '.env');
    // Nigdy nie nadpisujemy prawdziwego pliku .env właściciela.
    const bylWczesniej = existsSync(sciezka);
    if (!bylWczesniej) writeFileSync(sciezka, 'WARTOSC_TESTOWA=1\n', 'utf8');
    try {
      const status = execFileSync('git', ['status', '--porcelain'], { cwd: KORZEN, encoding: 'utf8' });
      expect(status).not.toContain('.env\n');
      expect(status.split('\n').some((l) => l.trim().endsWith('.env'))).toBe(false);
    } finally {
      if (!bylWczesniej) rmSync(sciezka, { force: true });
    }
  });
});

describe('Karta F00 punkt 2 · .env.example ma nazwy zmiennych bez wartości', () => {
  const tresc = readFileSync(resolve(KORZEN, '.env.example'), 'utf8');

  it.each([
    'VITE_SPOTIFY_CLIENT_ID',
    'VITE_SPOTIFY_REDIRECT_URI',
    'VITE_TRYB_ATRAPY',
  ])('zawiera nazwę %s', (nazwa) => {
    expect(tresc).toContain(`${nazwa}=`);
  });

  it('żadna zmienna nie ma wpisanej wartości', () => {
    const zWartoscia = tresc
      .split('\n')
      .filter((linia) => !linia.trimStart().startsWith('#'))
      .filter((linia) => linia.includes('='))
      .filter((linia) => linia.split('=').slice(1).join('=').trim() !== '');
    expect(zWartoscia).toEqual([]);
  });
});

describe('Karta F00 punkt 2 · blokada odczytu .env w .claude/settings.json', () => {
  const ustawienia = JSON.parse(readFileSync(resolve(KORZEN, '.claude/settings.json'), 'utf8'));

  it('ma reguły „deny” dla odczytu .env i .env.*', () => {
    const deny = ustawienia.permissions?.deny ?? [];
    expect(deny).toContain('Read(.env)');
    expect(deny).toContain('Read(.env.*)');
  });

  it('blokuje też zmianę .env (reguła Edit)', () => {
    const deny = ustawienia.permissions?.deny ?? [];
    expect(deny).toContain('Edit(.env)');
    expect(deny).toContain('Edit(.env.*)');
  });

  it('pozostawia .env.example do odczytu', () => {
    const deny = ustawienia.permissions?.deny ?? [];
    expect(deny).toContain('Read(!.env.example)');
  });

  it('nie usuwa ustawień, które już były w pliku (hook Trail-code)', () => {
    // Karta F00: „Blokady są dopisywane do istniejących ustawień, nie zastępują ich.”
    expect(ustawienia.hooks?.SessionStart).toBeDefined();
    const polecenia = JSON.stringify(ustawienia.hooks.SessionStart);
    expect(polecenia).toContain('.trail/hook.cjs');
  });
});
