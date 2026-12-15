import { Router } from 'express';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

const ulogaSchema = z.enum(['ADMIN', 'KORISNIK']);

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'Neispravan email' }));

const lozinkaSchema = z
  .string()
  .min(8, 'Lozinka mora imati barem 8 znakova')
  .regex(/[a-z]/, 'Mora sadržavati malo slovo')
  .regex(/[A-Z]/, 'Mora sadržavati veliko slovo')
  .regex(/\d/, 'Mora sadržavati broj')
  .regex(/[^a-zA-Z0-9]/, 'Mora sadržavati poseban znak');

const noviKorisnikSchema = z.object({
  ime: z.string().trim().min(2).max(50).optional(),
  email: emailSchema,
  lozinka: lozinkaSchema,
  uloga: ulogaSchema.default('KORISNIK'),
});

const promjenaKorisnikaSchema = z.object({
  ime: z.string().trim().min(2).max(50).optional(),
  email: emailSchema,
  uloga: ulogaSchema,
});

const promjenaLozinkeSchema = z.object({
  lozinka: lozinkaSchema,
});

const blokadaSchema = z.object({
  razlog: z
    .string()
    .trim()
    .min(3, 'Razlog blokade mora imati barem 3 znaka')
    .max(500, 'Razlog blokade ne smije imati više od 500 znakova'),
});

const sigurniSelect = {
  id: true,
  ime: true,
  email: true,
  uloga: true,
  aktivan: true,
  blokiran: true,
  razlogBlokade: true,
  blokiranAt: true,
  createdAt: true,
};

// GET /api/korisnici — admin
router.get('/', requireAuth, requireAdmin, async (req, res) => {
  const data = await prisma.korisnik.findMany({
    orderBy: { createdAt: 'desc' },
    select: sigurniSelect,
  });

  res.json({ success: true, data });
});

// GET /api/korisnici/:id — admin
router.get('/:id', requireAuth, requireAdmin, async (req, res) => {
  const data = await prisma.korisnik.findUnique({
    where: { id: req.params.id },
    select: sigurniSelect,
  });

  if (!data) {
    return res.status(404).json({
      success: false,
      message: 'Korisnik ne postoji',
    });
  }

  res.json({ success: true, data });
});

// POST /api/korisnici — admin
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  const data = noviKorisnikSchema.parse(req.body);
  const hash = await bcrypt.hash(data.lozinka, 12);

  const korisnik = await prisma.korisnik.create({
    data: {
      ime: data.ime ?? data.email.split('@')[0],
      email: data.email,
      lozinkaHash: hash,
      uloga: data.uloga,
    },
    select: sigurniSelect,
  });

  res.status(201).json({ success: true, data: korisnik });
});

// PUT /api/korisnici/:id — admin; samo ime, email, uloga
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  const data = promjenaKorisnikaSchema.parse(req.body);

  const postojeci = await prisma.korisnik.findUnique({
    where: { id: req.params.id },
  });

  if (!postojeci) {
    return res.status(404).json({
      success: false,
      message: 'Korisnik ne postoji',
    });
  }

  // ne dopusti da zadnji admin postane običan korisnik
  if (postojeci.uloga === 'ADMIN' && data.uloga === 'KORISNIK') {
    const drugiAdmini = await prisma.korisnik.count({
      where: {
        uloga: 'ADMIN',
        aktivan: true,
        id: { not: req.params.id },
      },
    });

    if (drugiAdmini === 0) {
      return res.status(400).json({
        success: false,
        message: 'Mora ostati barem jedan aktivni administrator',
      });
    }
  }

  const korisnik = await prisma.korisnik.update({
    where: { id: req.params.id },
    data: {
      ime: data.ime ?? postojeci.ime,
      email: data.email,
      uloga: data.uloga,
    },
    select: sigurniSelect,
  });

  res.json({ success: true, data: korisnik });
});

// PUT /api/korisnici/:id/lozinka — admin
router.put('/:id/lozinka', requireAuth, requireAdmin, async (req, res) => {
  const { lozinka } = promjenaLozinkeSchema.parse(req.body);
  const hash = await bcrypt.hash(lozinka, 12);

  await prisma.korisnik.update({
    where: { id: req.params.id },
    data: { lozinkaHash: hash },
  });

  res.json({ success: true, message: 'Lozinka je promijenjena' });
});

// POST /api/korisnici/:id/blokiraj — admin
router.post('/:id/blokiraj', requireAuth, requireAdmin, async (req, res) => {
  const id = req.params.id;
  const { razlog } = blokadaSchema.parse(req.body);

  if (id === req.korisnik.id) {
    return res.status(400).json({
      success: false,
      message: 'Ne možeš blokirati vlastiti račun',
    });
  }

  const korisnik = await prisma.korisnik.findUnique({
    where: { id },
    select: { id: true, uloga: true, aktivan: true, blokiran: true },
  });

  if (!korisnik) {
    return res.status(404).json({
      success: false,
      message: 'Korisnik ne postoji',
    });
  }

  if (korisnik.blokiran) {
    return res.status(400).json({
      success: false,
      message: 'Korisnik je već blokiran',
    });
  }

  if (korisnik.uloga === 'ADMIN' && korisnik.aktivan) {
    const drugiAdmini = await prisma.korisnik.count({
      where: {
        uloga: 'ADMIN',
        aktivan: true,
        id: { not: id },
      },
    });

    if (drugiAdmini === 0) {
      return res.status(400).json({
        success: false,
        message: 'Mora ostati barem jedan aktivni administrator',
      });
    }
  }

  const [vlasnistvo, tudjePonude] = await Promise.all([
    prisma.predmet.findMany({
      where: { vlasnikId: id, status: 'AKTIVAN' },
      select: {
        id: true,
        ponude: { select: { korisnikId: true }, distinct: ['korisnikId'] },
      },
    }),
    prisma.predmet.findMany({
      where: {
        status: 'AKTIVAN',
        vlasnikId: { not: id },
        ponude: { some: { korisnikId: id } },
      },
      select: {
        id: true,
        vlasnikId: true,
        pocetnaCijena: true,
        ponude: { select: { korisnikId: true }, distinct: ['korisnikId'] },
      },
    }),
  ]);

  const sada = new Date();

  const rezultat = await prisma.$transaction(async (tx) => {
    await tx.korisnik.update({
      where: { id },
      data: {
        aktivan: false,
        blokiran: true,
        razlogBlokade: razlog,
        blokiranAt: sada,
      },
    });

    let blokiraneAukcije = 0;
    let uklonjenePonude = 0;
    let obavijesti = 0;

    // Prodavač je blokiran: sve njegove aktivne aukcije se blokiraju.
    for (const predmet of vlasnistvo) {
      const update = await tx.predmet.updateMany({
        where: { id: predmet.id, status: 'AKTIVAN' },
        data: {
          status: 'BLOKIRAN',
          zatvoreno: sada,
          pobjednikId: null,
        },
      });

      if (update.count === 0) continue;
      blokiraneAukcije++;

      const primatelji = [
        ...new Set(
          predmet.ponude
            .map((ponuda) => ponuda.korisnikId)
            .filter((korisnikId) => korisnikId !== id),
        ),
      ];

      for (const korisnikId of primatelji) {
        await tx.obavijest.create({
          data: {
            korisnikId,
            tip: 'AUKCIJA_BLOKIRANA',
            predmetId: predmet.id,
            razlog,
          },
        });
        obavijesti++;
      }
    }

    // Blokirani korisnik kao ponuđač ne smije ostati u aktivnim aukcijama.
    for (const predmet of tudjePonude) {
      const ponude = await tx.ponuda.findMany({
        where: { predmetId: predmet.id, korisnikId: id },
        select: { id: true },
      });

      if (ponude.length === 0) continue;

      await tx.ponuda.deleteMany({
        where: { predmetId: predmet.id, korisnikId: id },
      });
      uklonjenePonude += ponude.length;

      const najvisa = await tx.ponuda.findFirst({
        where: { predmetId: predmet.id },
        orderBy: { iznos: 'desc' },
        select: { iznos: true },
      });

      await tx.predmet.update({
        where: { id: predmet.id },
        data: {
          trenutnaCijena: najvisa?.iznos ?? predmet.pocetnaCijena,
        },
      });

      const primatelji = [
        ...new Set([
          predmet.vlasnikId,
          ...predmet.ponude
            .map((ponuda) => ponuda.korisnikId)
            .filter((korisnikId) => korisnikId !== id),
        ]),
      ];

      for (const korisnikId of primatelji) {
        await tx.obavijest.create({
          data: {
            korisnikId,
            tip: 'PONUDA_BLOKIRANA',
            predmetId: predmet.id,
            razlog,
          },
        });
        obavijesti++;
      }
    }

    return { blokiraneAukcije, uklonjenePonude, obavijesti };
  });

  res.json({
    success: true,
    message: 'Korisnik je blokiran',
    data: rezultat,
  });
});

// DELETE /api/korisnici/:id — admin; deaktivacija, ne brisanje
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = req.params.id;

  const korisnik = await prisma.korisnik.findUnique({
    where: { id },
  });

  if (!korisnik) {
    return res.status(404).json({
      success: false,
      message: 'Korisnik ne postoji',
    });
  }

  if (id === req.korisnik.id) {
    return res.status(400).json({
      success: false,
      message: 'Ne možeš deaktivirati vlastiti račun',
    });
  }

  // ne dopusti da ostane nula aktivnih admina
  if (korisnik.uloga === 'ADMIN' && korisnik.aktivan) {
    const drugiAdmini = await prisma.korisnik.count({
      where: {
        uloga: 'ADMIN',
        aktivan: true,
        id: { not: id },
      },
    });

    if (drugiAdmini === 0) {
      return res.status(400).json({
        success: false,
        message: 'Mora ostati barem jedan aktivni administrator',
      });
    }
  }

  const zavisnosti = await prisma.korisnik.findUnique({
    where: { id },
    select: {
      _count: {
        select: {
          predmeti: true,
          dobiveni: true,
          ponude: true,
        },
      },
    },
  });

  const imaPovijest =
    (zavisnosti?._count.predmeti ?? 0) > 0 ||
    (zavisnosti?._count.dobiveni ?? 0) > 0 ||
    (zavisnosti?._count.ponude ?? 0) > 0;

  // Korisnik s predmetima ili ponudama čuva se kao deaktiviran zbog povijesti
  // i stranih ključeva. Korisnik bez povijesti se trajno briše.
  if (imaPovijest) {
    await prisma.korisnik.update({
      where: { id },
      data: { aktivan: false },
    });

    return res.json({
      success: true,
      message: 'Korisnik je deaktiviran',
    });
  }

  await prisma.korisnik.delete({ where: { id } });

  res.json({
    success: true,
    message: 'Korisnik je trajno obrisan',
  });
});

export default router;