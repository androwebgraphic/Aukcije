import { http } from '../api/http.js';

const eur = (centi) => (centi == null ? null : centi / 100);

function mapPredmet(predmet) {
  if (!predmet) return predmet;

  const slikeDetalji = (predmet.slike ?? []).map((slika) =>
    typeof slika === 'string' ? { url: slika } : slika
  );

  return {
    ...predmet,
    slikeDetalji,
    pocetnaCijena: eur(predmet.pocetnaCijena),
    trenutnaCijena: eur(predmet.trenutnaCijena),
    kategorija: predmet.kategorija?.id ?? predmet.kategorijaId,
    oznake: (predmet.oznake ?? []).map((red) => red.oznaka ?? red),
    slike: slikeDetalji.map((slika) => slika.url),
    ponude: (predmet.ponude ?? []).map((ponuda) => ({
      ...ponuda,
      cijena: eur(ponuda.iznos),
      datum: ponuda.createdAt,
    })),
  };
}

function noviPredmetPayload(predmet) {
  const oznake = (predmet.oznake ?? [])
    .map((oznaka) => (oznaka && typeof oznaka === 'object' ? oznaka.id : oznaka))
    .filter(Boolean);

  return {
    naziv: predmet.naziv,
    opis: predmet.opis,
    pocetnaCijena: Math.round(Number(predmet.pocetnaCijena) * 100),
    minimalniKorak: predmet.minimalniKorak ?? 100,
    stanje: predmet.stanje,
    godinaNastanka: predmet.godinaNastanka,
    zavrsava: predmet.zavrsava,
    kategorijaId: predmet.kategorijaId ?? predmet.kategorija,
    oznake,
  };
}

function promjenaPayload(predmet) {
  return {
    ...(predmet.naziv !== undefined ? { naziv: predmet.naziv } : {}),
    ...(predmet.opis !== undefined ? { opis: predmet.opis } : {}),
    ...(predmet.stanje !== undefined ? { stanje: predmet.stanje } : {}),
    ...(predmet.godinaNastanka !== undefined
      ? { godinaNastanka: predmet.godinaNastanka }
      : {}),
    ...(predmet.zavrsava !== undefined ? { zavrsava: predmet.zavrsava } : {}),
    ...(predmet.kategorija !== undefined || predmet.kategorijaId !== undefined
      ? { kategorijaId: predmet.kategorijaId ?? predmet.kategorija }
      : {}),
    ...(predmet.oznake !== undefined
      ? {
          oznake: predmet.oznake
            .map((oznaka) =>
              oznaka && typeof oznaka === 'object' ? oznaka.id : oznaka
            )
            .filter(Boolean),
        }
      : {}),
  };
}

const PredmetiServicesApi = {
  get: async () => {
    const odgovor = await http('/api/predmeti?limit=100');
    return {
      ...odgovor,
      data: (odgovor.data ?? []).map(mapPredmet),
    };
  },

  getByID: async (id) => {
    const odgovor = await http(`/api/predmeti/${id}`);
    return {
      ...odgovor,
      data: mapPredmet(odgovor.data),
    };
  },

  dodaj: (predmet) =>
    http('/api/predmeti', {
      method: 'POST',
      body: noviPredmetPayload(predmet),
    }),

  promijeni: (id, predmet) =>
    http(`/api/predmeti/${id}`, {
      method: 'PUT',
      body: promjenaPayload(predmet),
    }),

  obrisi: (id) => http(`/api/predmeti/${id}`, { method: 'DELETE' }),

  dohvatiStranicu: async (stranica = 1, velicina = 12, q = '', dodatno = {}) => {
    const limit = Math.min(Math.max(Number(velicina) || 12, 1), 100);
    const params = new URLSearchParams({
      page: String(stranica),
      limit: String(limit),
      q: q ?? '',
    });

    if (dodatno.kategorija) params.set('kategorija', dodatno.kategorija);
    if (dodatno.sort) params.set('sort', dodatno.sort);

    const odgovor = await http(`/api/predmeti?${params.toString()}`);

    return {
      ...odgovor,
      data: (odgovor.data ?? []).map(mapPredmet),
      ukupnoStranica: odgovor.meta?.totalPages ?? 0,
      ukupnoStavki: odgovor.meta?.total ?? 0,
    };
  },

  dajPonudu: (id, iznosCent) =>
    http(`/api/predmeti/${id}/ponude`, {
      method: 'POST',
      body: { iznos: iznosCent },
    }),

  getMojeAukcije: async () => {
    const odgovor = await http('/api/moje-aukcije');
    return { ...odgovor, data: (odgovor.data ?? []).map(mapPredmet) };
  },

  getOmiljene: async () => {
    const odgovor = await http('/api/omiljeni');
    return { ...odgovor, data: (odgovor.data ?? []).map(mapPredmet) };
  },

  dodajOmiljeni: (id) =>
    http(`/api/predmeti/${id}/omiljeno`, { method: 'POST' }),

  ukloniOmiljeni: (id) =>
    http(`/api/predmeti/${id}/omiljeno`, { method: 'DELETE' }),

  obrisiSliku: (id) => http(`/api/slike/${id}`, { method: 'DELETE' }),

  dodajSliku: (id, blob) => {
    const forma = new FormData();
    forma.append('slika', blob, 'slika.png');
    return http(`/api/predmeti/${id}/slike`, {
      method: 'POST',
      body: forma,
    });
  },
};

export default PredmetiServicesApi;
