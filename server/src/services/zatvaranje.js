import cron from 'node-cron';
import { prisma } from '../prisma.js';

export async function zatvoriIstekle() {
  const istekle = await prisma.predmet.findMany({
    where: {
      status: 'AKTIVAN',
      zavrsava: { lte: new Date() },
    },
    select: {
      id: true,
      ponude: {
        orderBy: { iznos: 'desc' },
        take: 1,
        select: { korisnikId: true },
      },
    },
  });

  for (const predmet of istekle) {
    await prisma.predmet.update({
      where: { id: predmet.id },
      data: {
        status: 'ZAVRSEN',
        zatvoreno: new Date(),
        pobjednikId: predmet.ponude[0]?.korisnikId ?? null,
      },
    });
  }

  return istekle.length;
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
