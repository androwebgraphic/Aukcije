import { Router } from 'express';
import { prisma } from '../prisma.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// GET /api/obavijesti
router.get('/obavijesti', requireAuth, async (req, res) => {
  const data = await prisma.obavijest.findMany({
    where: { korisnikId: req.korisnik.id },
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: {
      id: true,
      tip: true,
      predmetId: true,
      razgovorId: true,
      razlog: true,
      procitanoAt: true,
      createdAt: true,
      predmet: {
        select: {
          id: true,
          naziv: true,
          status: true,
          trenutnaCijena: true,
          zavrsava: true,
        },
      },
    },
  });

  res.json({ success: true, data });
});

// GET /api/obavijesti/broj
router.get('/obavijesti/broj', requireAuth, async (req, res) => {
  const broj = await prisma.obavijest.count({
    where: { korisnikId: req.korisnik.id, procitanoAt: null },
  });

  res.json({ success: true, data: { broj } });
});

// PATCH /api/obavijesti/:id/procitano
router.patch('/obavijesti/:id/procitano', requireAuth, async (req, res) => {
  const rezultat = await prisma.obavijest.updateMany({
    where: {
      id: req.params.id,
      korisnikId: req.korisnik.id,
    },
    data: { procitanoAt: new Date() },
  });

  if (rezultat.count === 0) {
    return res.status(404).json({
      success: false,
      message: 'Obavijest ne postoji',
    });
  }

  res.json({ success: true });
});

export default router;
