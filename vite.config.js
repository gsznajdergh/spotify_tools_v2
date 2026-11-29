import { defineConfig } from 'vite';
import { wtyczkaCsp } from './polityka-bezpieczenstwa.js';

// Adres lokalny jest ustalony w docs/plan.md (D13): http://127.0.0.1:5173/.
// Spotify nie przyjmuje juz adresu "localhost", a zarejestrowany adres powrotu
// musi sie zgadzac dokladnie, dlatego port jest wymuszony (strictPort).
export default defineConfig({
  // CSP w <meta> tylko w zbudowanej wersji (audyt, znalezisko Z2) — opis
  // w polityka-bezpieczenstwa.js.
  plugins: [wtyczkaCsp()],
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 5173, strictPort: true },
  test: {
    // Testy nie potrzebuja przegladarki: widoki zwracaja HTML jako tekst.
    environment: 'node',
    include: ['testy/**/*.test.js'],
    setupFiles: ['testy/konfiguracja.js'],
  },
});
