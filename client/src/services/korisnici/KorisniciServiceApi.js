import { http } from '../api/http.js';

const ulogaFront = (uloga) => String(uloga ?? '').toLowerCase();
const ulogaBaza = (uloga) => String(uloga ?? 'korisnik').toUpperCase();

function mapKorisnik(korisnik) {
  if (!korisnik) return korisnik;
  return { ...korisnik, uloga: ulogaFront(korisnik.uloga) };
}

const KorisniciServiceApi = {
  get: async () => {
    const odgovor = await http('/api/korisnici');
    return {
      ...odgovor,
      data: (odgovor.data ?? []).map(mapKorisnik),
    };
  },

  getById: async (id) => {
    const odgovor = await http(`/api/korisnici/${id}`);
    return {
      ...odgovor,
      data: mapKorisnik(odgovor.data),
    };
  },

  dodaj: async (korisnik) => {
    const odgovor = await http('/api/korisnici', {
      method: 'POST',
      body: {
        ime: korisnik.ime || undefined,
        email: korisnik.email,
        lozinka: korisnik.lozinka,
        uloga: ulogaBaza(korisnik.uloga),
      },
    });

    return { ...odgovor, data: mapKorisnik(odgovor.data) };
  },

  registriraj: async ({ ime, email, lozinka }) => {
    const odgovor = await http('/api/auth/registracija', {
      method: 'POST',
      body: { ime, email, lozinka },
    });

    return { ...odgovor, data: mapKorisnik(odgovor.data) };
  },

  promijeni: async (id, korisnik) => {
    const odgovor = await http(`/api/korisnici/${id}`, {
      method: 'PUT',
      body: {
        ime: korisnik.ime || undefined,
        email: korisnik.email,
        uloga: ulogaBaza(korisnik.uloga),
      },
    });

    return { ...odgovor, data: mapKorisnik(odgovor.data) };
  },

  promijeniLozinku: (id, lozinka) =>
    http(`/api/korisnici/${id}/lozinka`, {
      method: 'PUT',
      body: { lozinka },
    }),

  obrisi: (id) => http(`/api/korisnici/${id}`, { method: 'DELETE' }),

  blokiraj: (id, razlog) =>
    http(`/api/korisnici/${id}/blokiraj`, {
      method: 'POST',
      body: { razlog },
    }),

  prijava: async (email, lozinka) => {
    const odgovor = await http('/api/auth/prijava', {
      method: 'POST',
      body: { email, lozinka },
    });

    return { ...odgovor, data: mapKorisnik(odgovor.data) };
  },

  trenutni: async () => {
    const odgovor = await http('/api/auth/me');
    return { ...odgovor, data: mapKorisnik(odgovor.data) };
  },

  odjava: () => http('/api/auth/odjava', { method: 'POST' }),
};

export default KorisniciServiceApi;
