import { afterAll, describe, expect, it } from 'vitest';
import { api, cleanup, PREFIX, registerAgent } from './helpers.js';
import { prisma } from '../src/prisma.js';

afterAll(cleanup);

let kategorijaSeq = 0;

async function pripremi() {
  const vlasnik = await registerAgent('vlasnik');
  const ponudac1 = await registerAgent('ponudac1');
  const ponudac2 = await registerAgent('ponudac2');

  const kategorija = await prisma.kategorija.create({
    data: {
      naziv: `${PREFIX} kategorija ${++kategorijaSeq}`,
      opis: 'Testna kategorija za ponude.',
    },
  });

  const odgovor = await vlasnik.agent
    .post('/api/predmeti')
    .send({
      naziv: `${PREFIX} predmet`,
      opis: 'Ovo je testni opis predmeta za ponude.',
      pocetnaCijena: 1000,
      zavrsava: new Date(Date.now() + 86400000).toISOString(),
      kategorijaId: kategorija.id,
    })
    .expect(201);

  return { vlasnik, ponudac1, ponudac2, predmet: odgovor.body.data };
}

describe('ponude i omiljeni', () => {
  it('ponuda povećava cijenu, a pravila se poštuju', async () => {
    const { vlasnik, ponudac1, ponudac2, predmet } = await pripremi();
    const id = predmet.id;

    const prva = await ponudac1.agent
      .post(`/api/predmeti/${id}/ponude`)
      .send({ iznos: 1100 })
      .expect(201);

    expect(prva.body.data.iznos).toBe(1100);

    const nakon = await api.get(`/api/predmeti/${id}`).expect(200);
    expect(nakon.body.data.trenutnaCijena).toBe(1100);

    await vlasnik.agent
      .post(`/api/predmeti/${id}/ponude`)
      .send({ iznos: 1200 })
      .expect(403);

    await ponudac2.agent
      .post(`/api/predmeti/${id}/ponude`)
      .send({ iznos: 1100 })
      .expect(400);
  });

  it('dvije istovremene ponude — jedna prolazi', async () => {
    const { ponudac1, ponudac2, predmet } = await pripremi();

    const [a, b] = await Promise.all([
      ponudac1.agent
        .post(`/api/predmeti/${predmet.id}/ponude`)
        .send({ iznos: 1200 }),
      ponudac2.agent
        .post(`/api/predmeti/${predmet.id}/ponude`)
        .send({ iznos: 1200 }),
    ]);

    const statusi = [a.status, b.status].sort();
    expect(statusi[0]).toBe(201);
    expect(statusi[1]).toBeGreaterThanOrEqual(400);
  });

  it('povijest ponuda ne vraća emailove', async () => {
    const { ponudac1, predmet } = await pripremi();

    await ponudac1.agent
      .post(`/api/predmeti/${predmet.id}/ponude`)
      .send({ iznos: 1100 })
      .expect(201);

    const res = await api
      .get(`/api/predmeti/${predmet.id}/ponude`)
      .expect(200);

    expect(res.body.data.length).toBeGreaterThan(0);
    expect(JSON.stringify(res.body)).not.toContain('@example.com');
  });

  it('admin može trajno obrisati predmet s ponudama', async () => {
    const { ponudac1, predmet } = await pripremi();

    await ponudac1.agent
      .post(`/api/predmeti/${predmet.id}/ponude`)
      .send({ iznos: 1100 })
      .expect(201);

    const admin = await registerAgent('admin-brisanje', 'ADMIN');

    const obrisano = await admin.agent
      .delete(`/api/predmeti/${predmet.id}`)
      .expect(200);

    expect(obrisano.body.message).toBe('Predmet je obrisan');
    expect(
      await prisma.predmet.findUnique({ where: { id: predmet.id } }),
    ).toBeNull();
  });

  it('omiljeni se dodaju i uklanjaju', async () => {
    const { ponudac1, predmet } = await pripremi();

    await ponudac1.agent
      .post(`/api/predmeti/${predmet.id}/omiljeno`)
      .expect(200);

    const lista = await ponudac1.agent.get('/api/omiljeni').expect(200);
    expect(lista.body.data.some((p) => p.id === predmet.id)).toBe(true);

    await ponudac1.agent
      .delete(`/api/predmeti/${predmet.id}/omiljeno`)
      .expect(200);
  });
});
