import { Router } from 'express';
import { prisma } from '../prisma.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const includePredmeta = {
  kategorija: true,
  slike: { orderBy: { pozicija: 'asc' } },
  oznake: { include: { oznaka: true } },
  vlasnik: { select: { id: true, ime: true } },
  ponude: {
    orderBy: { iznos: 'desc' },
    take: 1,
    select: {
      id: true,
      iznos: true,
      createdAt: true,
      korisnik: { select: { id: true, ime: true } },
    },
  },
  _count: { select: { ponude: true } },
};

// GET /api/omiljeni
router.get('/omiljeni', requireAuth, async (req, res) => {
  const data = await prisma.omiljeni.findMany({
    where: { korisnikId: req.korisnik.id },
    orderBy: { createdAt: 'desc' },
    include: {
      predmet: { include: includePredmeta },
    },
  });

  res.json({
    success: true,
    data: data.map((red) => red.predmet),
  });
});

// POST /api/predmeti/:id/omiljeno
router.post('/predmeti/:id/omiljeno', requireAuth, async (req, res) => {
  const predmet = await prisma.predmet.findUnique({
    where: { id: req.params.id },
    select: { id: true },
  });

  if (!predmet) {
    return res.status(404).json({ success: false, message: 'Predmet ne postoji' });
  }

  await prisma.omiljeni.upsert({
    where: {
      korisnikId_predmetId: {
        korisnikId: req.korisnik.id,
        predmetId: req.params.id,
      },
    },
    update: {},
    create: {
      korisnikId: req.korisnik.id,
      predmetId: req.params.id,
    },
  });

  res.json({ success: true, message: 'Predmet je u omiljenima' });
});

// DELETE /api/predmeti/:id/omiljeno
router.delete('/predmeti/:id/omiljeno', requireAuth, async (req, res) => {
  await prisma.omiljeni.deleteMany({
    where: {
      korisnikId: req.korisnik.id,
      predmetId: req.params.id,
    },
  });

  res.json({ success: true, message: 'Predmet je uklonjen iz omiljenih' });
});

export default router;
