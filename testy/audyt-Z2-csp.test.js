/**
 * Audyt bezpieczeństwa, znalezisko Z2 (29.11.2026): polityka CSP w zbudowanej
 * stronie. Test pilnuje, żeby polityka nie rozszczelniła się przy kolejnej
 * zmianie: skrypty tylko z własnego serwera i SDK Spotify, zapytania tylko
 * do Spotify, bez 'unsafe-inline' i 'unsafe-eval' dla skryptów, bez `*`.
 */

import { describe, it, expect } from 'vitest';
import { DYREKTYWY_CSP, POLITYKA_CSP, wtyczkaCsp } from '../polityka-bezpieczenstwa.js';
import { DOMENY_SPOTIFY } from '../src/atrapa/fetch.js';

function dyrektywa(nazwa) {
  const linia = DYREKTYWY_CSP.find((d) => d.split(' ')[0] === nazwa);
  return linia ? linia.split(' ').slice(1) : null;
}

describe('Z2 · polityka bezpieczeństwa treści (CSP)', () => {
  it('skrypty tylko z własnego serwera i z sdk.scdn.co, bez kodu wpisanego w stronę', () => {
    expect(dyrektywa('script-src')).toEqual(["'self'", 'https://sdk.scdn.co']);
    expect(POLITYKA_CSP).not.toMatch(/'unsafe-eval'/);
    expect(dyrektywa('script-src')).not.toContain("'unsafe-inline'");
  });

  it('zapytania wychodzą tylko do własnego serwera i do domen Spotify z N3', () => {
    const zrodla = dyrektywa('connect-src');
    expect(zrodla[0]).toBe("'self'");
    for (const zrodlo of zrodla.slice(1)) {
      expect(DOMENY_SPOTIFY).toContain(new URL(zrodlo).hostname);
    }
  });

  it('żadna dyrektywa nie dopuszcza wszystkiego', () => {
    for (const linia of DYREKTYWY_CSP) {
      const zrodla = linia.split(' ').slice(1);
      expect(zrodla).not.toContain('*');
      expect(zrodla).not.toContain('https:');
    }
    expect(dyrektywa('default-src')).toEqual(["'self'"]);
    expect(dyrektywa('object-src')).toEqual(["'none'"]);
  });

  it('wtyczka działa tylko przy budowaniu i wstawia <meta> na początek <head>', () => {
    const wtyczka = wtyczkaCsp();
    expect(wtyczka.apply).toBe('build');
    const [znacznik] = wtyczka.transformIndexHtml();
    expect(znacznik).toEqual({
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: POLITYKA_CSP },
      injectTo: 'head-prepend',
    });
  });
});
