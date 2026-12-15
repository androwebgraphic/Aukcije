const MALA_SLOVA = 'abcdefghijkmnopqrstuvwxyz';
const VELIKA_SLOVA = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const BROJEVI = '23456789';
const ZNACAJI = '!@#$%^&*()-_=+';
const SVI_ZNAKOVI = MALA_SLOVA + VELIKA_SLOVA + BROJEVI + ZNACAJI;

function slucajanIndeks(maks) {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const vrijednost = new Uint32Array(1);
    crypto.getRandomValues(vrijednost);
    return vrijednost[0] % maks;
  }
  return Math.floor(Math.random() * maks);
}

function slucajanZnak(znakovi) {
  return znakovi[slucajanIndeks(znakovi.length)];
}

/**
 * Generira lozinku koja zadovoljava pravila registracije:
 * najmanje 8 znakova, malo i veliko slovo, broj i interpunkcijski znak.
 */
export function generirajLozinku(duljina = 16) {
  const minimalnaDuljina = Math.max(8, duljina);
  const znakovi = [
    slucajanZnak(MALA_SLOVA),
    slucajanZnak(VELIKA_SLOVA),
    slucajanZnak(BROJEVI),
    slucajanZnak(ZNACAJI),
  ];

  while (znakovi.length < minimalnaDuljina) {
    znakovi.push(slucajanZnak(SVI_ZNAKOVI));
  }

  // Kriptografski snažno miješanje da obavezna slova/znakovi ne budu uvijek na početku.
  for (let i = znakovi.length - 1; i > 0; i--) {
    const j = slucajanIndeks(i + 1);
    [znakovi[i], znakovi[j]] = [znakovi[j], znakovi[i]];
  }

  return znakovi.join('');
}

export function pravilaLozinke(lozinka = '') {
  return {
    duljina: lozinka.length >= 8,
    maloSlovo: /[a-z]/.test(lozinka),
    velikoSlovo: /[A-Z]/.test(lozinka),
    broj: /\d/.test(lozinka),
    znak: /[^a-zA-Z0-9]/.test(lozinka),
  };
}
