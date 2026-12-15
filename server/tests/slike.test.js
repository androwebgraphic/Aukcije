import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { afterAll, describe, expect, it } from 'vitest';
import { cleanup, PREFIX, registerAgent } from './helpers.js';
import { prisma } from '../src/prisma.js';
import { uploadDir } from '../src/middleware/upload.js';

afterAll(cleanup);

let seq = 0;

describe('responzivne slike', () => {
  it('generira varijante za mobitel, tablet i desktop i briše ih s predmetom', async () => {
    const vlasnik = await registerAgent('slike-vlasnik');

    const kategorija = await prisma.kategorija.create({
      data: {
        naziv: `${PREFIX} slike kategorija ${++seq}`,
        opis: 'Testna kategorija za slike.',
      },
    });

    const predmet = await vlasnik.agent
      .post('/api/predmeti')
      .send({
        naziv: `${PREFIX} slike predmet`,
        opis: 'Ovo je testni opis predmeta za slike.',
        pocetnaCijena: 1000,
        zavrsava: new Date(Date.now() + 86400000).toISOString(),
        kategorijaId: kategorija.id,
      })
      .expect(201);

    const slikaBuffer = await sharp({
      create: {
        width: 900,
        height: 900,
        channels: 3,
        background: { r: 120, g: 80, b: 60 },
      },
    })
      .png()
      .toBuffer();

    const odgovor = await vlasnik.agent
      .post(`/api/predmeti/${predmet.body.data.id}/slike`)
      .attach('slika', slikaBuffer, {
        filename: 'slika.png',
        contentType: 'image/png',
      })
      .expect(201);

    const slika = odgovor.body.data;
    expect(slika.url).toMatch(/^\/uploads\//);
    expect(slika.urlMala).toMatch(/-320\.webp$/);
    expect(slika.urlSrednja).toMatch(/-640\.webp$/);
    expect(slika.urlVelika).toMatch(/-960\.webp$/);

    const datoteke = [
      slika.url,
      slika.urlMala,
      slika.urlSrednja,
      slika.urlVelika,
    ].map((url) => path.basename(url));

    for (const datoteka of datoteke) {
      await expect(
        fs.stat(path.join(uploadDir, datoteka)),
      ).resolves.toBeTruthy();
    }

    await vlasnik.agent
      .delete(`/api/predmeti/${predmet.body.data.id}`)
      .expect(200);

    for (const datoteka of datoteke) {
      await expect(
        fs.stat(path.join(uploadDir, datoteka)),
      ).rejects.toThrow();
    }
  });
});
