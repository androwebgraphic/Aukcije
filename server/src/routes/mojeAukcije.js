import { Router } from 'express';
import { prisma } from '../prisma.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// GET /api/moje-aukcije — samo predmeti prijavljenog korisnika
router.get('/moje-aukcije', requireAuth, async (req, res) => {
  const data = await prisma.predmet.findMany({
    where: { vlasnikId: req.korisnik.id },
    orderBy: { dodano: 'desc' },
    select: {
      id: true,
      naziv: true,
      dodano: true,
      zavrsava: true,
      status: true,
      pocetnaCijena: true,
      trenutnaCijena: true,
      _count: { select: { ponude: true } },
    },
  });

  res.json({ success: true, data });
});

export default router;
