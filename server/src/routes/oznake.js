import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

const schema = z.object({
  naziv: z.string().trim().min(2, 'Naziv mora imati barem 2 znaka').max(30),
});

// GET /api/oznake — javno
router.get('/', async (req, res) => {
  const data = await prisma.oznaka.findMany({
    orderBy: { naziv: 'asc' },
    include: {
      _count: { select: { predmeti: true } },
    },
  });

  res.json({ success: true, data });
});

// GET /api/oznake/:id — javno
router.get('/:id', async (req, res) => {
  const data = await prisma.oznaka.findUnique({
    where: { id: req.params.id },
    include: { _count: { select: { predmeti: true } } },
  });

  if (!data) {
    return res.status(404).json({ success: false, message: 'Oznaka ne postoji' });
  }

  res.json({ success: true, data });
});

// POST /api/oznake — svaki prijavljeni korisnik
router.post('/', requireAuth, async (req, res) => {
  const data = schema.parse(req.body);

  const oznaka = await prisma.oznaka.create({ data });

  res.status(201).json({ success: true, data: oznaka });
});

// PUT /api/oznake/:id — admin
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  const data = schema.parse(req.body);

  const oznaka = await prisma.oznaka.update({
    where: { id: req.params.id },
    data,
  });

  res.json({ success: true, data: oznaka });
});

// DELETE /api/oznake/:id — admin
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = req.params.id;

  const oznaka = await prisma.oznaka.findUnique({
    where: { id },
  });

  if (!oznaka) {
    return res.status(404).json({
      success: false,
      message: 'Oznaka ne postoji',
    });
  }

  // OznakaPredmeta ima onDelete: Cascade, ali ovo je eksplicitno i sigurno
  await prisma.$transaction([
    prisma.oznakaPredmeta.deleteMany({
      where: { oznakaId: id },
    }),
    prisma.oznaka.delete({
      where: { id },
    }),
  ]);

  res.json({ success: true, message: 'Oznaka je obrisana' });
});

export default router;