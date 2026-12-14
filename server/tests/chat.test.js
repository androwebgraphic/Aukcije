import { afterAll, describe, expect, it } from 'vitest';
import { api, cleanup, PREFIX, registerAgent } from './helpers.js';
import { prisma } from '../src/prisma.js';
import { zatvoriIstekle } from '../src/services/zatvaranje.js';

afterAll(cleanup);

let seq = 0;

async function pripremi() {
  const vlasnik = await registerAgent('chat-vlasnik');
  const pobjednik = await registerAgent('chat-pobjednik');
  const treci = await registerAgent('chat-treci');

  const kategorija = await prisma.kategorija.create({
    data: {
      naziv: `${PREFIX} chat kategorija ${++seq}`,
      opis: 'Testna kategorija za razgovor.',
    },
  });

  const predmet = await vlasnik.agent
    .post('/api/predmeti')
    .send({
      naziv: `${PREFIX} chat predmet`,
      opis: 'Ovo je testni opis predmeta za razgovor.',
      pocetnaCijena: 1000,
      zavrsava: new Date(Date.now() + 86400000).toISOString(),
      kategorijaId: kategorija.id,
    })
    .expect(201);

  await pobjednik.agent
    .post(`/api/predmeti/${predmet.body.data.id}/ponude`)
    .send({ iznos: 1200 })
    .expect(201);

  await prisma.predmet.update({
    where: { id: predmet.body.data.id },
    data: { zavrsava: new Date(Date.now() - 1000) },
  });

  await zatvoriIstekle();

  return {
    vlasnik,
    pobjednik,
    treci,
    predmet: predmet.body.data,
  };
}

describe('obavijesti i privatni razgovor', () => {
  it('nakon završetka kreira obavijesti i razgovor samo za prodavača i pobjednika', async () => {
    const { vlasnik, pobjednik, treci, predmet } = await pripremi();

    const sellerNotif = await vlasnik.agent
      .get('/api/obavijesti')
      .expect(200);
    expect(sellerNotif.body.data[0].tip).toBe(
      'AUKCIJA_ZAVRSENA_PRODAVAC',
    );
    expect(sellerNotif.body.data[0].razgovorId).toBeTruthy();

    const buyerNotif = await pobjednik.agent
      .get('/api/obavijesti')
      .expect(200);
    expect(buyerNotif.body.data[0].tip).toBe('AUKCIJA_POBJEDA');
    expect(buyerNotif.body.data[0].razgovorId).toBeTruthy();

    const chatId = buyerNotif.body.data[0].razgovorId;

    const sellerChat = await vlasnik.agent
      .get(`/api/razgovori/${chatId}`)
      .expect(200);
    expect(sellerChat.body.data.uloga).toBe('prodavac');

    const buyerChat = await pobjednik.agent
      .get(`/api/razgovori/${chatId}`)
      .expect(200);
    expect(buyerChat.body.data.uloga).toBe('kupac');

    await vlasnik.agent
      .post(`/api/razgovori/${chatId}/poruke`)
      .send({ sadrzaj: 'Možemo se dogovoriti o preuzimanju?' })
      .expect(201);

    const nakonPoruke = await pobjednik.agent
      .get(`/api/razgovori/${chatId}`)
      .expect(200);

    expect(nakonPoruke.body.data.poruke.length).toBe(1);
    expect(nakonPoruke.body.data.poruke[0].sadrzaj).toBe(
      'Možemo se dogovoriti o preuzimanju?',
    );
    expect(nakonPoruke.body.data.poruke[0].moja).toBe(false);

    await treci.agent.get(`/api/razgovori/${chatId}`).expect(404);
    await treci.agent
      .post(`/api/razgovori/${chatId}/poruke`)
      .send({ sadrzaj: 'Neovlaštena poruka' })
      .expect(404);
  });

  it('javni predmet i povijest ponuda ne otkrivaju imena ni emailove', async () => {
    const { vlasnik, pobjednik, predmet } = await pripremi();

    const javni = await api.get(`/api/predmeti/${predmet.id}`).expect(200);
    expect(javni.body.data.vlasnik).toBeUndefined();
    expect(JSON.stringify(javni.body)).not.toContain('chat-vlasnik');
    expect(JSON.stringify(javni.body)).not.toContain(vlasnik.email);

    const povijest = await api
      .get(`/api/predmeti/${predmet.id}/ponude`)
      .expect(200);
    expect(povijest.body.data[0].korisnik).toBeUndefined();
    expect(JSON.stringify(povijest.body)).not.toContain('chat-pobjednik');
    expect(JSON.stringify(povijest.body)).not.toContain(pobjednik.email);
  });
});
