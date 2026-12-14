import cron from 'node-cron';
import { prisma } from '../prisma.js';
import { env } from '../config/env.js';

/**
 * Zatvara istekle aukcije, postavlja pobjednika i u istoj transakciji
 * kreira obavijesti i privatni razgovor između prodavača i pobjednika.
 */
export async function zatvoriIstekle() {
  const istekle = await prisma.predmet.findMany({
    where: {
      status: 'AKTIVAN',
      zavrsava: { lte: new Date() },
    },
    select: {
      id: true,
      vlasnikId: true,
      ponude: {
        orderBy: { iznos: 'desc' },
        take: 1,
        select: { korisnikId: true },
      },
    },
  });

  let zatvoreno = 0;

  for (const predmet of istekle) {
    const pobjednikId = predmet.ponude[0]?.korisnikId ?? null;

    const uradjeno = await prisma.$transaction(async (tx) => {
      const update = await tx.predmet.updateMany({
        where: { id: predmet.id, status: 'AKTIVAN' },
        data: {
          status: 'ZAVRSEN',
          zatvoreno: new Date(),
          pobjednikId,
        },
      });

      if (update.count === 0) return false;

      // U developmentu se aukcija zatvara, ali obavijesti i chat se ne kreiraju.
      if (!env.CHAT_ENABLED) return true;

      let razgovor = null;

      if (pobjednikId) {
        razgovor = await tx.razgovor.upsert({
          where: { predmetId: predmet.id },
          update: {},
          create: {
            predmetId: predmet.id,
            prodavacId: predmet.vlasnikId,
            kupacId: pobjednikId,
          },
        });

        await tx.obavijest.create({
          data: {
            korisnikId: pobjednikId,
            tip: 'AUKCIJA_POBJEDA',
            predmetId: predmet.id,
            razgovorId: razgovor.id,
          },
        });
      }

      await tx.obavijest.create({
        data: {
          korisnikId: predmet.vlasnikId,
          tip: 'AUKCIJA_ZAVRSENA_PRODAVAC',
          predmetId: predmet.id,
          razgovorId: razgovor?.id ?? null,
        },
      });

      const ponude = await tx.ponuda.findMany({
        where: { predmetId: predmet.id },
        select: { korisnikId: true },
        distinct: ['korisnikId'],
      });

      for (const ponuda of ponude) {
        if (ponuda.korisnikId === pobjednikId) continue;

        await tx.obavijest.create({
          data: {
            korisnikId: ponuda.korisnikId,
            tip: 'AUKCIJA_IZGUBLJENA',
            predmetId: predmet.id,
          },
        });
      }

      return true;
    });

    if (uradjeno) zatvoreno++;
  }

  return zatvoreno;
}

export function pokreniZatvaranje() {
  return cron.schedule('* * * * *', async () => {
    try {
      const broj = await zatvoriIstekle();
      if (broj > 0) {
        console.log(`Zatvoreno aukcija: ${broj}`);
      }
    } catch (error) {
      console.error('Greška pri zatvaranju aukcija:', error);
    }
  });
}
