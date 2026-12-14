import { Router } from 'express';
import { prisma } from '../prisma.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

// GET /api/statistike/javno — javni brojači za početnu
router.get('/statistike/javno', async (req, res) => {
  const [kategorije, predmeti, oznake, korisnici] = await Promise.all([
    prisma.kategorija.count(),
    prisma.predmet.count(),
    prisma.oznaka.count(),
    prisma.korisnik.count({ where: { aktivan: true } }),
  ]);

  res.json({
    success: true,
    data: { kategorije, predmeti, oznake, korisnici },
  });
});

// GET /api/statistike — admin
router.get('/statistike', requireAuth, requireAdmin, async (req, res) => {
  const [korisnici, predmeti, aktivneAukcije, ponude, zavrseneAukcije, promet] =
    await Promise.all([
      prisma.korisnik.count(),
      prisma.predmet.count(),
      prisma.predmet.count({ where: { status: 'AKTIVAN' } }),
      prisma.ponuda.count(),
      prisma.predmet.count({ where: { status: 'ZAVRSEN' } }),
      prisma.predmet.aggregate({
        where: { status: 'ZAVRSEN' },
        _sum: { trenutnaCijena: true },
      }),
    ]);

  res.json({
    success: true,
    data: {
      korisnici,
      predmeti,
      aktivneAukcije,
      ponude,
      zavrseneAukcije,
      prometCent: promet._sum.trenutnaCijena ?? 0,
    },
  });
});

export default router;
