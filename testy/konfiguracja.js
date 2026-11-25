/**
 * Wspólna konfiguracja testów (vite.config.js → test.setupFiles).
 *
 * Przed każdym testem `fetch` jest podmieniany na funkcję, która po prostu
 * rzuca błędem. To siatka bezpieczeństwa dla F00-KA4 i N3: test, który zapomni
 * włączyć atrapę, nie wyjdzie w internet — od razu się wywali z czytelnym
 * komunikatem. Atrapę włącza każdy test sam, w swoim `beforeEach`.
 */

import { beforeEach, afterEach } from 'vitest';

function zabronioneFetch(zasob) {
  const adres = typeof zasob === 'string' ? zasob : (zasob?.url ?? '(nieznany adres)');
  throw new Error(
    `Test próbował wywołać sieć bez atrapy: ${adres}. `
    + 'W testach aplikacja łączy się wyłącznie z atrapą Spotify (F00-KA4, N3). '
    + 'Włącz atrapę przez wlaczAtrape() z src/atrapa/fetch.js.',
  );
}

beforeEach(() => {
  globalThis.fetch = zabronioneFetch;
});

afterEach(() => {
  globalThis.fetch = zabronioneFetch;
});
