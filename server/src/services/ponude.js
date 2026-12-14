import { Prisma } from '@prisma/client';
import { prisma } from '../prisma.js';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const MAX_POKUSAJA = 3;

export async function dajPonudu({ predmetId, korisnikId, iznos }) {
  for (let pokusaj = 1; pokusaj <= MAX_POKUSAJA; pokusaj++) {
    try {
      return await prisma.$transaction(
        async (tx) => {
          const predmet = await tx.predmet.findUnique({
            where: { id: predmetId },
          });

          if (!predmet) {
            throw new HttpError(404, 'Predmet ne postoji');
          }

          if (predmet.status !== 'AKTIVAN') {
            throw new HttpError(409, 'Aukcija nije aktivna');
          }

          if (predmet.zavrsava <= new Date()) {
            throw new HttpError(409, 'Aukcija je završila');
          }

          if (predmet.vlasnikId === korisnikId) {
            throw new HttpError(403, 'Ne možeš licitirati na vlastiti predmet');
          }

          if (!Number.isInteger(iznos) || iznos <= 0) {
            throw new HttpError(400, 'Iznos mora biti pozitivan cijeli broj centi');
          }

          const minimalno = predmet.trenutnaCijena + predmet.minimalniKorak;

          if (iznos < minimalno) {
            throw new HttpError(400, `Minimalna ponuda je ${minimalno} centi`);
          }

          const ponuda = await tx.ponuda.create({
            data: { predmetId, korisnikId, iznos },
          });

          await tx.predmet.update({
            where: { id: predmetId },
            data: { trenutnaCijena: iznos },
          });

          return ponuda;
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
      );
    } catch (error) {
      // P2034 = serialization conflict; pokušaj ponovno
      if (error.code === 'P2034' && pokusaj < MAX_POKUSAJA) {
        continue;
      }

      throw error;
    }
  }

  throw new HttpError(409, 'Konflikt pri upisu ponude, pokušaj ponovno');
}
