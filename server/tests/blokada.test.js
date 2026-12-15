import { afterAll, describe, expect, it } from 'vitest';
import { api, cleanup, PREFIX, registerAgent } from './helpers.js';
import { prisma } from '../src/prisma.js';

afterAll(cleanup);

let seq = 0;

async function napraviPredmet(vlasnik) {
  const kategorija = await prisma.kategorija.create({
    data: {
      naziv: `${PREFIX} blokada kategorija ${++seq}`,
      opis: 'Testna kategorija za blokadu.',
    },
  });

  const odgovor = await vlasnik.agent
    .post('/api/predmeti')
    .send({
      naziv: `${PREFIX} blokada predmet`,
      opis: 'Ovo je testni opis predmeta za blokadu.',
      pocetnaCijena: 1000,
      zavrsava: new Date(Date.now() + 86400000).toISOString(),
      kategorijaId: kategorija.id,
    })
    .expect(201);

  return odgovor.body.data;
}

describe('blokada korisnika', () => {
  it('blokira prodavača, blokira njegove aktivne aukcije i obavještava ponuđače', async () => {
    const admin = await registerAgent('blokada-admin', 'ADMIN');
    const prodavac = await registerAgent('blokada-prodavac');
    const ponudac1 = await registerAgent('blokada-ponudac1');
    const ponudac2 = await registerAgent('blokada-ponudac2');
    const predmet = await napraviPredmet(prodavac);

    await ponudac1.agent
      .post(`/api/predmeti/${predmet.id}/ponude`)
      .send({ iznos: 1100 })
      .expect(201);
    await ponudac2.agent
      .post(`/api/predmeti/${predmet.id}/ponude`)
      .send({ iznos: 1200 })
      .expect(201);

    const prodavacKorisnik = await prisma.korisnik.findUnique({
      where: { email: prodavac.email },
    });

    const rezultat = await admin.agent
      .post(`/api/korisnici/${prodavacKorisnik.id}/blokiraj`)
      .send({ razlog: 'nepoštivanje uvjeta korištenja' })
      .expect(200);

    expect(rezultat.body.data.blokiraneAukcije).toBe(1);
    expect(rezultat.body.data.obavijesti).toBeGreaterThanOrEqual(2);

    const nakon = await api
      .get(`/api/predmeti/${predmet.id}`)
      .expect(200);
    expect(nakon.body.data.status).toBe('BLOKIRAN');

    await prodavac.agent.get('/api/auth/me').expect(401);

    const obavijest = await ponudac1.agent
      .get('/api/obavijesti')
      .expect(200);
    expect(
      obavijest.body.data.some(
        (o) =>
          o.tip === 'AUKCIJA_BLOKIRANA' &&
          o.razlog === 'nepoštivanje uvjeta korištenja',
      ),
    ).toBe(true);
  });

  it('blokira ponuđača, uklanja njegove ponude i obavještava prodavača', async () => {
    const admin = await registerAgent('blokada-admin2', 'ADMIN');
    const prodavac = await registerAgent('blokada-prodavac2');
    const ponudac = await registerAgent('blokada-ponudac3');
    const drugiPonudac = await registerAgent('blokada-ponudac4');
    const predmet = await napraviPredmet(prodavac);

    await drugiPonudac.agent
      .post(`/api/predmeti/${predmet.id}/ponude`)
      .send({ iznos: 1100 })
      .expect(201);
    await ponudac.agent
      .post(`/api/predmeti/${predmet.id}/ponude`)
      .send({ iznos: 1200 })
      .expect(201);

    const korisnik = await prisma.korisnik.findUnique({
      where: { email: ponudac.email },
    });

    const rezultat = await admin.agent
      .post(`/api/korisnici/${korisnik.id}/blokiraj`)
      .send({ razlog: 'nepoštivanje uvjeta ponuditelja' })
      .expect(200);

    expect(rezultat.body.data.uklonjenePonude).toBe(1);

    const nakon = await api
      .get(`/api/predmeti/${predmet.id}`)
      .expect(200);
    expect(nakon.body.data.status).toBe('AKTIVAN');
    expect(nakon.body.data.trenutnaCijena).toBe(1100);

    const prodavacObavijest = await prodavac.agent
      .get('/api/obavijesti')
      .expect(200);
    expect(
      prodavacObavijest.body.data.some(
        (o) =>
          o.tip === 'PONUDA_BLOKIRANA' &&
          o.razlog === 'nepoštivanje uvjeta ponuditelja',
      ),
    ).toBe(true);
  });
});
