import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { dajPonudu } from '../services/ponude.js';

const router = Router();

const ponudaSchema = z.object({
  iznos: z.coerce
    .number()
    .int('Iznos mora biti cijeli broj centi')
    .positive('Iznos mora biti pozitivan'),
});

// POST /api/predmeti/:id/ponude
router.post('/predmeti/:id/ponude', requireAuth, async (req, res) => {
  const { iznos } = ponudaSchema.parse(req.body);

  const ponuda = await dajPonudu({
    predmetId: req.params.id,
    korisnikId: req.korisnik.id,
    iznos,
  });

  res.status(201).json({ success: true, data: ponuda });
});

// GET /api/predmeti/:id/ponude — javno, bez emailova
router.get('/predmeti/:id/ponude', async (req, res) => {
  const data = await prisma.ponuda.findMany({
    where: { predmetId: req.params.id },
    orderBy: { iznos: 'desc' },
    select: {
      id: true,
      iznos: true,
      createdAt: true,
      korisnik: { select: { id: true, ime: true } },
    },
  });

  res.json({ success: true, data });
});

// GET /api/moje-ponude
router.get('/moje-ponude', requireAuth, async (req, res) => {
  const data = await prisma.ponuda.findMany({
    where: { korisnikId: req.korisnik.id },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      iznos: true,
      createdAt: true,
      predmet: {
        select: {
          id: true,
          naziv: true,
          status: true,
          zavrsava: true,
          trenutnaCijena: true,
        },
      },
    },
  });

  res.json({ success: true, data });
});

export default router;
