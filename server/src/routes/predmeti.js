import fs from 'node:fs/promises';
import path from 'node:path';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { uploadDir } from '../middleware/upload.js';

const router = Router();

const statusSchema = z.enum(['AKTIVAN', 'ZAVRSEN', 'OTKAZAN', 'BLOKIRAN']);

const listaSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
  q: z.string().trim().max(100).optional(),
  kategorija: z.string().trim().optional(),
  oznaka: z.string().trim().optional(),
  status: statusSchema.optional(),
  sort: z
    .enum([
      'najnovije',
      'zavrsava',
      'cijena-asc',
      'cijena-desc',
      'naziv-asc',
      'naziv-desc',
      'datum-postavljanja-asc',
      'datum-postavljanja-desc',
      'datum-zavrsetka-asc',
      'datum-zavrsetka-desc',
    ])
    .default('najnovije'),
});

const osnovniSchema = z.object({
  naziv: z.string().trim().min(3, 'Naziv mora imati barem 3 znaka').max(100),
  opis: z.string().trim().min(10, 'Opis mora imati barem 10 znakova').max(3000),
  pocetnaCijena: z.coerce
    .number()
    .int('Cijena mora biti cijeli broj centi')
    .positive('Cijena mora biti pozitivna'),
  minimalniKorak: z.preprocess(
    (v) => (v === null || v === '' ? 100 : v),
    z.coerce.number().int().positive().default(100)
  ),
  stanje: z.preprocess(
    (v) => (v === null || v === '' ? undefined : v),
    z.string().trim().max(50).optional()
  ),
  godinaNastanka: z.preprocess(
    (v) => (v === null || v === '' ? undefined : v),
    z.coerce
      .number()
      .int()
      .min(1000, 'Godina nastanka mora biti između 1000 i tekuće godine')
      .max(new Date().getFullYear(), 'Godina nastanka ne može biti u budućnosti')
      .optional()
  ),
  zavrsava: z.coerce.date(),
  kategorijaId: z.string().trim().min(1, 'Kategorija je obavezna'),
  oznake: z.array(z.string().trim().min(1)).default([]),
});

const promjenaSchema = z
  .object({
    naziv: z.string().trim().min(3).max(100).optional(),
    opis: z.string().trim().min(10).max(3000).optional(),
    stanje: z.preprocess(
      (v) => (v === null || v === '' ? undefined : v),
      z.string().trim().max(50).optional()
    ),
    godinaNastanka: z.preprocess(
      (v) => (v === null || v === '' ? undefined : v),
      z.coerce
        .number()
        .int()
        .min(1000, 'Godina nastanka mora biti između 1000 i tekuće godine')
        .max(new Date().getFullYear(), 'Godina nastanka ne može biti u budućnosti')
        .optional()
    ),
    zavrsava: z.coerce.date().optional(),
    kategorijaId: z.string().trim().min(1).optional(),
    oznake: z.array(z.string().trim().min(1)).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Nema polja za promjenu',
  });

const includePredmeta = {
  kategorija: true,
  slike: { orderBy: { pozicija: 'asc' } },
  oznake: { include: { oznaka: true } },
  ponude: {
    orderBy: { iznos: 'desc' },
    take: 1,
    select: {
      id: true,
      iznos: true,
      createdAt: true,
    },
  },
  _count: { select: { ponude: true } },
};

async function provjeriKategoriju(kategorijaId) {
  const kategorija = await prisma.kategorija.findUnique({
    where: { id: kategorijaId },
    select: { id: true },
  });

  if (!kategorija) {
    const greska = new Error('Kategorija ne postoji');
    greska.status = 400;
    throw greska;
  }
}

async function provjeriOznake(oznake) {
  if (!oznake || oznake.length === 0) return;

  const jedinstvene = [...new Set(oznake)];
  const pronadene = await prisma.oznaka.findMany({
    where: { id: { in: jedinstvene } },
    select: { id: true },
  });

  if (pronadene.length !== jedinstvene.length) {
    const greska = new Error('Neka od oznaka ne postoji');
    greska.status = 400;
    throw greska;
  }
}

// GET /api/predmeti — javno; pretraga, filteri i straničenje
router.get('/', async (req, res) => {
  const { page, limit, q, kategorija, oznaka, status, sort } =
    listaSchema.parse(req.query);

  const where = {
    ...(status ? { status } : {}),
    ...(kategorija ? { kategorijaId: kategorija } : {}),
    ...(oznaka ? { oznake: { some: { oznakaId: oznaka } } } : {}),
    ...(q
      ? {
          OR: [
            { naziv: { contains: q, mode: 'insensitive' } },
            { opis: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const orderBy = {
    najnovije: { dodano: 'desc' },
    zavrsava: { zavrsava: 'asc' },
    'cijena-asc': { trenutnaCijena: 'asc' },
    'cijena-desc': { trenutnaCijena: 'desc' },
    'naziv-asc': { naziv: 'asc' },
    'naziv-desc': { naziv: 'desc' },
    'datum-postavljanja-asc': { dodano: 'asc' },
    'datum-postavljanja-desc': { dodano: 'desc' },
    'datum-zavrsetka-asc': { zavrsava: 'asc' },
    'datum-zavrsetka-desc': { zavrsava: 'desc' },
  }[sort];

  const [data, total] = await Promise.all([
    prisma.predmet.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: includePredmeta,
    }),
    prisma.predmet.count({ where }),
  ]);

  res.json({
    success: true,
    data,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

// GET /api/predmeti/:id — javno
router.get('/:id', async (req, res) => {
  const data = await prisma.predmet.findUnique({
    where: { id: req.params.id },
    include: includePredmeta,
  });

  if (!data) {
    return res.status(404).json({
      success: false,
      message: 'Predmet ne postoji',
    });
  }

  res.json({ success: true, data });
});

// POST /api/predmeti — prijavljeni korisnik
router.post('/', requireAuth, async (req, res) => {
  const data = osnovniSchema.parse(req.body);

  if (data.zavrsava <= new Date()) {
    return res.status(400).json({
      success: false,
      message: 'Datum završetka mora biti u budućnosti',
    });
  }

  await provjeriKategoriju(data.kategorijaId);
  await provjeriOznake(data.oznake);

  const predmet = await prisma.predmet.create({
    data: {
      naziv: data.naziv,
      opis: data.opis,
      pocetnaCijena: data.pocetnaCijena,
      trenutnaCijena: data.pocetnaCijena,
      minimalniKorak: data.minimalniKorak,
      stanje: data.stanje,
      godinaNastanka: data.godinaNastanka,
      zavrsava: data.zavrsava,
      kategorijaId: data.kategorijaId,
      vlasnikId: req.korisnik.id,
      status: 'AKTIVAN',
      ...(data.oznake.length > 0
        ? {
            oznake: {
              create: data.oznake.map((oznakaId) => ({ oznakaId })),
            },
          }
        : {}),
    },
    include: includePredmeta,
  });

  res.status(201).json({ success: true, data: predmet });
});

// PUT /api/predmeti/:id — vlasnik ili admin
router.put('/:id', requireAuth, async (req, res) => {
  const data = promjenaSchema.parse(req.body);

  const postojeci = await prisma.predmet.findUnique({
    where: { id: req.params.id },
    include: { _count: { select: { ponude: true } } },
  });

  if (!postojeci) {
    return res.status(404).json({
      success: false,
      message: 'Predmet ne postoji',
    });
  }

  const jeVlasnik = postojeci.vlasnikId === req.korisnik.id;
  const jeAdmin = req.korisnik.uloga === 'ADMIN';

  if (!jeVlasnik && !jeAdmin) {
    return res.status(403).json({
      success: false,
      message: 'Možeš mijenjati samo svoj predmet',
    });
  }

  if (jeVlasnik && !jeAdmin && postojeci._count.ponude > 0) {
    return res.status(409).json({
      success: false,
      message: 'Predmet se ne može mijenjati nakon prve ponude',
    });
  }

  if (data.zavrsava && data.zavrsava <= new Date()) {
    return res.status(400).json({
      success: false,
      message: 'Datum završetka mora biti u budućnosti',
    });
  }

  if (data.kategorijaId) {
    await provjeriKategoriju(data.kategorijaId);
  }

  if (data.oznake) {
    await provjeriOznake(data.oznake);
  }

  const updateData = {
    ...(data.naziv !== undefined ? { naziv: data.naziv } : {}),
    ...(data.opis !== undefined ? { opis: data.opis } : {}),
    ...(data.stanje !== undefined ? { stanje: data.stanje } : {}),
    ...(data.godinaNastanka !== undefined
      ? { godinaNastanka: data.godinaNastanka }
      : {}),
    ...(data.zavrsava !== undefined ? { zavrsava: data.zavrsava } : {}),
    ...(data.kategorijaId !== undefined
      ? { kategorijaId: data.kategorijaId }
      : {}),
    ...(data.oznake !== undefined
      ? {
          oznake: {
            deleteMany: {},
            create: data.oznake.map((oznakaId) => ({ oznakaId })),
          },
        }
      : {}),
  };

  const predmet = await prisma.predmet.update({
    where: { id: req.params.id },
    data: updateData,
    include: includePredmeta,
  });

  res.json({ success: true, data: predmet });
});

// DELETE /api/predmeti/:id — vlasnik ili admin
router.delete('/:id', requireAuth, async (req, res) => {
  const predmet = await prisma.predmet.findUnique({
    where: { id: req.params.id },
    include: {
      _count: { select: { ponude: true } },
      slike: { select: { url: true } },
    },
  });

  if (!predmet) {
    return res.status(404).json({
      success: false,
      message: 'Predmet ne postoji',
    });
  }

  const jeVlasnik = predmet.vlasnikId === req.korisnik.id;
  const jeAdmin = req.korisnik.uloga === 'ADMIN';

  if (!jeVlasnik && !jeAdmin) {
    return res.status(403).json({
      success: false,
      message: 'Možeš brisati samo svoj predmet',
    });
  }

  // Vlasnik predmet s ponudama može samo otkazati; admin ga može trajno
  // obrisati zajedno s ponudama, slikama i razgovorima (cascade).
  if (predmet._count.ponude > 0 && !jeAdmin) {
    await prisma.predmet.update({
      where: { id: req.params.id },
      data: {
        status: 'OTKAZAN',
        zatvoreno: new Date(),
      },
    });

    return res.json({
      success: true,
      message: 'Predmet ima ponude pa je označen kao otkazan',
    });
  }

  await prisma.predmet.delete({
    where: { id: req.params.id },
  });

  await Promise.all(
    predmet.slike.map((slika) =>
      fs
        .unlink(path.join(uploadDir, path.basename(slika.url)))
        .catch(() => {})
    )
  );

  res.json({ success: true, message: 'Predmet je obrisan' });
});

export default router;
