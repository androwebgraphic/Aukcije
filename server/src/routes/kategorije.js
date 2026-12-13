import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

const schema = z.object({
  naziv: z.string().trim().min(3, 'Naziv mora imati barem 3 znaka').max(30),
  opis: z.string().trim().min(10, 'Opis treba imati najmanje 10 znakova').max(300),
  ikona: z.string().trim().max(50).optional(),
});

router.get('/', async (req, res) => {
  const data = await prisma.kategorija.findMany({
    orderBy: { naziv: 'asc' },
  });

  res.json({ success: true, data });
});

router.get('/:id', async (req, res) => {
  const data = await prisma.kategorija.findUnique({
    where: { id: req.params.id },
  });

  if (!data) {
    return res.status(404).json({
      success: false,
      message: 'Kategorija ne postoji',
    });
  }

  res.json({ success: true, data });
});

router.post('/', requireAuth, requireAdmin, async (req, res) => {
  const data = schema.parse(req.body);

  const kategorija = await prisma.kategorija.create({ data });

  res.status(201).json({ success: true, data: kategorija });
});

router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  const data = schema.parse(req.body);

  const kategorija = await prisma.kategorija.update({
    where: { id: req.params.id },
    data,
  });

  res.json({ success: true, data: kategorija });
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const broj = await prisma.predmet.count({
    where: { kategorijaId: req.params.id },
  });

  if (broj > 0) {
    return res.status(409).json({
      success: false,
      message: `Kategorija ima ${broj} predmeta i ne može se obrisati`,
    });
  }

  await prisma.kategorija.delete({
    where: { id: req.params.id },
  });

  res.json({ success: true, message: 'Kategorija je obrisana' });
});

export default router;
