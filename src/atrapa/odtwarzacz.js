/**
 * Atrapa odtwarzacza dla F07 (karta F00, punkt 4).
 *
 * Przyjmuje polecenia „odtwórz” i „zatrzymaj” i pozwala zasymulować błąd.
 * Nie łączy się z niczym — prawdziwy Web Playback SDK dochodzi w F07.
 */

export function utworzAtrapeOdtwarzacza({ premium = true } = {}) {
  let bladNastepnego = null;

  const stan = {
    gotowy: true,
    odtwarza: false,
    adresUtworu: null,
    premium,
    /** Każde polecenie, które atrapa dostała — do sprawdzenia w testach. */
    polecenia: [],
  };

  return {
    stan() {
      return { ...stan, polecenia: [...stan.polecenia] };
    },

    /** Uzbraja błąd: następne polecenie zakończy się podanym komunikatem. */
    ustawBlad(komunikat = 'Nie udało się odtworzyć utworu.') {
      bladNastepnego = komunikat;
    },

    async odtworz(adresUtworu) {
      stan.polecenia.push({ polecenie: 'odtworz', adresUtworu });
      if (!premium) throw new Error('Odsłuch w aplikacji wymaga konta Spotify Premium.');
      if (bladNastepnego) {
        const komunikat = bladNastepnego;
        bladNastepnego = null;
        throw new Error(komunikat);
      }
      stan.odtwarza = true;
      stan.adresUtworu = adresUtworu;
    },

    async zatrzymaj() {
      stan.polecenia.push({ polecenie: 'zatrzymaj' });
      if (bladNastepnego) {
        const komunikat = bladNastepnego;
        bladNastepnego = null;
        throw new Error(komunikat);
      }
      stan.odtwarza = false;
    },
  };
}
