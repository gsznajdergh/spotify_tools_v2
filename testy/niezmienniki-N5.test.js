/**
 * Niezmiennik N5 (AGENTS.md, specyfikacja sekcja 7):
 * „aplikacja nie pokazuje «Zamień» i nie wykonuje zapisu na playliście,
 * której użytkownik nie może edytować”.
 *
 * Plik założony w karcie F06, bo dopiero ona buduje zapis (docs/plan.md,
 * sekcja 6). Od tej chwili zostaje bez zmian.
 *
 * „Możliwa edycja” ma jedno źródło prawdy (docs/plan.md, D10): jestem
 * właścicielem playlisty **albo** playlista jest współtworzona. Sprawdzamy to
 * po stronie aplikacji, zanim cokolwiek wyjdzie do Spotify — nie polegamy na
 * tym, że Spotify odmówi, bo o tożsamości decyduje sesja, nie dane z adresu URL
 * (specyfikacja, sekcja 7, zasada 5).
 *
 * Dane startowe mają na to przypadek: cudza playlista obserwowana użytkownika C
 * w bibliotece użytkownika A (DEC-19).
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { wlaczAtrape } from '../src/atrapa/fetch.js';
import { daneStartowe } from '../src/atrapa/dane-startowe.js';
import { ustawToken, zapomnijToken } from '../src/spotify/zapytania.js';
import { wczytajPlaylisty, wczytajWszystko } from '../src/spotify/playlisty.js';
import { naUtwor } from '../src/spotify/dostepnosc.js';
import { BladZablokowanegoZapisu, zapiszZamiane } from '../src/spotify/zamiana.js';
import { widokE1 } from '../src/widoki/e1.js';
import { widokE2 } from '../src/widoki/e2.js';
import { widokE4 } from '../src/widoki/e4.js';

const TOKEN = 'atrapa-token-dostepu';
const KONTO_A = { id: 'uzytkownik-a', kraj: 'PL' };

let atrapa;
let dane;

beforeEach(() => {
  dane = daneStartowe();
  atrapa = wlaczAtrape({ uzytkownik: 'uzytkownik-a', dane });
  ustawToken(TOKEN);
});

afterEach(() => {
  atrapa?.wylacz?.();
  zapomnijToken();
});

/** Cudza playlista obserwowana w modelu danych aplikacji. */
async function cudzaPlaylista() {
  const wszystkie = await wczytajPlaylisty({ konto: KONTO_A, tylkoDoEdycji: false });
  return wszystkie.find((p) => p.id === dane.obserwowanaId);
}

/** Dowolny niedostępny utwór — żeby mieć co podstawić pod próbę zapisu. */
function niedostepnyUtwor() {
  const poranek = dane.playlisty.find((p) => p.id === 'pl-poranek');
  const pozycja = poranek._pozycje.find((x) => x.track?.is_playable === false);
  return naUtwor(pozycja.track);
}

describe('N5 · bez „Zamień” i bez zapisu na playliście, której nie można edytować', () => {
  it('cudza playlista obserwowana nie ma „możliwa edycja = tak”', async () => {
    const cudza = await cudzaPlaylista();
    expect(cudza.mozliwaEdycja).toBe(false);
  });

  it('E1 nie pokazuje cudzej playlisty obserwowanej', async () => {
    const { playlisty } = await wczytajWszystko({ odczekaj: async () => {} });
    expect(playlisty.some((p) => p.id === dane.obserwowanaId)).toBe(false);

    const html = widokE1({ playlisty, licznik: 0 });
    expect(html).not.toContain(dane.obserwowanaId);
  });

  it('E2 cudzej playlisty nie ma ani jednego przycisku „Zamień”', async () => {
    const cudza = await cudzaPlaylista();
    cudza.pozycje = [{ numer: 1, rodzaj: 'utwor', utwor: niedostepnyUtwor() }];

    const html = widokE2({ playlista: cudza });
    expect(html).not.toContain('data-akcja="zamien"');
  });

  it('E4 cudzej playlisty nie ma przycisku „Zapisz”', async () => {
    const cudza = await cudzaPlaylista();
    const utwor = niedostepnyUtwor();

    const html = widokE4({ playlista: cudza, numer: 1, utwor });
    expect(html).not.toContain('data-akcja="zapisz-zamiane"');
  });

  it('zapis wywołany z pominięciem interfejsu jest blokowany przed wysłaniem', async () => {
    const cudza = await cudzaPlaylista();
    const utwor = niedostepnyUtwor();
    cudza.pozycje = [{ numer: 1, rodzaj: 'utwor', utwor }];

    const zapytaniaPrzed = atrapa.zapytania.length;
    let powod = null;
    try {
      await zapiszZamiane({
        playlista: cudza,
        utwor,
        adresWybranej: 'spotify:track:tr-nd-01-w1',
        odczekaj: async () => {},
      });
    } catch (e) {
      powod = e;
    }

    expect(powod).toBeInstanceOf(BladZablokowanegoZapisu);
    // Nic nie wyszło do Spotify: ani zapis, ani nawet sprawdzenie wersji.
    expect(atrapa.zapytania.length).toBe(zapytaniaPrzed);
    expect(atrapa.zapisy).toEqual([]);
  });

  it('playlista współtworzona jest do edycji — zapis na niej nie jest blokowany', async () => {
    // Jedyne źródło prawdy to `owner.id` albo `collaborative` (D10).
    const obserwowana = dane.playlisty.find((p) => p.id === dane.obserwowanaId);
    obserwowana.collaborative = true;

    const cudza = await cudzaPlaylista();
    expect(cudza.mozliwaEdycja).toBe(true);

    const utwor = niedostepnyUtwor();
    cudza.pozycje = [{ numer: 1, rodzaj: 'utwor', utwor }];

    // Ten sam niedostępny utwór stawiamy na współtworzonej playliście,
    // żeby zapis miał co zamienić.
    const surowy = dane.playlisty
      .find((p) => p.id === 'pl-poranek')._pozycje
      .find((x) => x.track?.is_playable === false).track;
    obserwowana._pozycje = [{ added_at: '2026-03-01T09:00:00Z', is_local: false, track: surowy }];
    obserwowana._utworyDoOdczytu = true;

    await zapiszZamiane({
      playlista: cudza,
      utwor,
      adresWybranej: 'spotify:track:tr-nd-01-w1',
      odczekaj: async () => {},
    });

    expect(atrapa.zapisy.map((z) => z.metoda)).toEqual(['POST', 'DELETE']);
  });
});
