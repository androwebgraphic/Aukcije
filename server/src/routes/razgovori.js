import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const sadrzajSchema = z.object({
  sadrzaj: z.string().trim().min(1, 'Poruka ne može biti prazna').max(2000),
});

const predmetSelect = {
  id: true,
  naziv: true,
  status: true,
  trenutnaCijena: true,
  zavrsava: true,
};

async function dohvatiRazgovor(id, korisnikId) {
  const razgovor = await prisma.razgovor.findUnique({
    where: { id },
    include: { predmet: { select: predmetSelect } },
  });

  if (!razgovor) return null;
  if (razgovor.prodavacId !== korisnikId && razgovor.kupacId !== korisnikId) {
    return null;
  }

  return razgovor;
}

// GET /api/razgovori
router.get('/razgovori', requireAuth, async (req, res) => {
  const korisnikId = req.korisnik.id;

  const razgovori = await prisma.razgovor.findMany({
    where: {
      OR: [{ prodavacId: korisnikId }, { kupacId: korisnikId }],
    },
    orderBy: { createdAt: 'desc' },
    include: {
      predmet: { select: predmetSelect },
      poruke: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: {
          id: true,
          sadrzaj: true,
          createdAt: true,
          posiljateljId: true,
        },
      },
    },
  });

  const data = razgovori.map((razgovor) => {
    const zadnja = razgovor.poruke[0];

    return {
      id: razgovor.id,
      predmet: razgovor.predmet,
      uloga: razgovor.prodavacId === korisnikId ? 'prodavac' : 'kupac',
      createdAt: razgovor.createdAt,
      zadnjaPoruka: zadnja
        ? {
            id: zadnja.id,
            sadrzaj: zadnja.sadrzaj,
            createdAt: zadnja.createdAt,
            moja: zadnja.posiljateljId === korisnikId,
          }
        : null,
    };
  });

  res.json({ success: true, data });
});

// GET /api/razgovori/:id
router.get('/razgovori/:id', requireAuth, async (req, res) => {
  const korisnikId = req.korisnik.id;
  const razgovor = await dohvatiRazgovor(req.params.id, korisnikId);

  if (!razgovor || razgovor.predmet.status !== 'ZAVRSEN') {
    return res.status(404).json({
      success: false,
      message: 'Razgovor ne postoji',
    });
  }

  const poruke = await prisma.poruka.findMany({
    where: { razgovorId: razgovor.id },
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      sadrzaj: true,
      createdAt: true,
      procitanoAt: true,
      posiljateljId: true,
    },
  });

  res.json({
    success: true,
    data: {
      id: razgovor.id,
      predmet: razgovor.predmet,
      uloga: razgovor.prodavacId === korisnikId ? 'prodavac' : 'kupac',
      poruke: poruke.map((poruka) => ({
        id: poruka.id,
        sadrzaj: poruka.sadrzaj,
        createdAt: poruka.createdAt,
        procitanoAt: poruka.procitanoAt,
        moja: poruka.posiljateljId === korisnikId,
      })),
    },
  });
});

// POST /api/razgovori/:id/poruke
router.post('/razgovori/:id/poruke', requireAuth, async (req, res) => {
  const korisnikId = req.korisnik.id;
  const razgovor = await dohvatiRazgovor(req.params.id, korisnikId);

  if (!razgovor || razgovor.predmet.status !== 'ZAVRSEN') {
    return res.status(404).json({
      success: false,
      message: 'Razgovor ne postoji',
    });
  }

  const { sadrzaj } = sadrzajSchema.parse(req.body);

  const poruka = await prisma.poruka.create({
    data: {
      razgovorId: razgovor.id,
      posiljateljId: korisnikId,
      sadrzaj,
    },
    select: {
      id: true,
      sadrzaj: true,
      createdAt: true,
      procitanoAt: true,
    },
  });

  res.status(201).json({
    success: true,
    data: { ...poruka, moja: true },
  });
});

// PATCH /api/razgovori/:id/procitano
router.patch('/razgovori/:id/procitano', requireAuth, async (req, res) => {
  const korisnikId = req.korisnik.id;
  const razgovor = await dohvatiRazgovor(req.params.id, korisnikId);

  if (!razgovor) {
    return res.status(404).json({
      success: false,
      message: 'Razgovor ne postoji',
    });
  }

  const rezultat = await prisma.poruka.updateMany({
    where: {
      razgovorId: razgovor.id,
      posiljateljId: { not: korisnikId },
      procitanoAt: null,
    },
    data: { procitanoAt: new Date() },
  });

  res.json({ success: true, data: { procitano: rezultat.count } });
});

export default router;
