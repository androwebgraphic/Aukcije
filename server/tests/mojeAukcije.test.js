import { afterAll, describe, expect, it } from 'vitest';
import { api, cleanup, PREFIX, registerAgent } from './helpers.js';
import { prisma } from '../src/prisma.js';

afterAll(cleanup);

let seq = 0;

async function kreirajPredmet(vlasnik, naziv) {
  const kategorija = await prisma.kategorija.create({
    data: {
      naziv: `${PREFIX} moje aukcije kategorija ${++seq}`,
      opis: 'Testna kategorija za moje aukcije.',
    },
  });

  const odgovor = await vlasnik.agent
    .post('/api/predmeti')
    .send({
      naziv,
      opis: 'Ovo je testni opis predmeta za moje aukcije.',
      pocetnaCijena: 1000,
      zavrsava: new Date(Date.now() + 86400000).toISOString(),
      kategorijaId: kategorija.id,
    })
    .expect(201);

  return odgovor.body.data;
}

describe('moje aukcije', () => {
  it('vraća samo aukcije prijavljenog korisnika s osnovnim podacima', async () => {
    const vlasnik = await registerAgent('moje-vlasnik');
    const drugi = await registerAgent('moje-drugi');

    const moja = await kreirajPredmet(
      vlasnik,
      `${PREFIX} moja aukcija`,
    );
    await kreirajPredmet(drugi, `${PREFIX} tuđa aukcija`);

    const odgovor = await vlasnik.agent
      .get('/api/moje-aukcije')
      .expect(200);

    expect(odgovor.body.data.length).toBe(1);
    expect(odgovor.body.data[0].naziv).toBe(`${PREFIX} moja aukcija`);
    expect(odgovor.body.data[0].dodano).toBeTruthy();
    expect(odgovor.body.data[0].zavrsava).toBeTruthy();
    expect(odgovor.body.data[0].status).toBe('AKTIVAN');
  });

  it('uključuje završene aukcije i ne dopušta pristup neprijavljenima', async () => {
    const vlasnik = await registerAgent('moje-zavrsene');
    const predmet = await kreirajPredmet(
      vlasnik,
      `${PREFIX} završena aukcija`,
    );

    await prisma.predmet.update({
      where: { id: predmet.id },
      data: { status: 'ZAVRSEN', zatvoreno: new Date() },
    });

    const odgovor = await vlasnik.agent
      .get('/api/moje-aukcije')
      .expect(200);

    expect(odgovor.body.data.some((a) => a.id === predmet.id)).toBe(true);
    expect(odgovor.body.data.find((a) => a.id === predmet.id).status).toBe(
      'ZAVRSEN',
    );

    await api.get('/api/moje-aukcije').expect(401);
  });
});
