import { Router } from 'express';
import bcrypt from 'bcrypt';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../prisma.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// samo prijava i registracija — ne i /me
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  // Testni suite registrira mnogo korisnika; u produkciji limit ostaje 30.
  skip: () => process.env.NODE_ENV === 'test',
});

const registracijaSchema = z.object({
  ime: z.string().trim().min(2, 'Ime mora imati barem 2 znaka').max(50),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: 'Neispravan email' })),
  lozinka: z
    .string()
    .min(8, 'Lozinka mora imati barem 8 znakova')
    .regex(/[a-z]/, 'Mora sadržavati malo slovo')
    .regex(/[A-Z]/, 'Mora sadržavati veliko slovo')
    .regex(/\d/, 'Mora sadržavati broj')
    .regex(/[^a-zA-Z0-9]/, 'Mora sadržavati poseban znak'),
});

const prijavaSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: 'Neispravan email' })),
  lozinka: z.string().min(1, 'Lozinka je obavezna'),
});

router.post('/registracija', authLimiter, async (req, res) => {
  const { ime, email, lozinka } = registracijaSchema.parse(req.body);

  const hash = await bcrypt.hash(lozinka, 12);

  const korisnik = await prisma.korisnik.create({
    data: {
      ime,
      email,
      lozinkaHash: hash,
      uloga: 'KORISNIK',
    },
    select: {
      id: true,
      email: true,
      ime: true,
      uloga: true,
    },
  });

  res.status(201).json({ success: true, data: korisnik });
});

router.post('/prijava', authLimiter, async (req, res) => {
  const { email, lozinka } = prijavaSchema.parse(req.body);

  const korisnik = await prisma.korisnik.findUnique({ where: { email } });

  const ok =
    korisnik &&
    korisnik.aktivan &&
    (await bcrypt.compare(lozinka, korisnik.lozinkaHash));

  if (!ok) {
    return res.status(401).json({
      success: false,
      message: 'Email i lozinka ne odgovaraju',
    });
  }

  // nova sesija pri svakoj prijavi — sprječava session fixation
  req.session.regenerate((error) => {
    if (error) {
      return res.status(500).json({
        success: false,
        message: 'Greška pri prijavi',
      });
    }

    req.session.korisnikId = korisnik.id;

    res.json({
      success: true,
      data: {
        id: korisnik.id,
        email: korisnik.email,
        ime: korisnik.ime,
        uloga: korisnik.uloga,
      },
    });
  });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ success: true, data: req.korisnik });
});

router.post('/odjava', (req, res) => {
  req.session.destroy(() =>
    res.json({ success: true, message: 'Odjavljeni ste' })
  );
});

export default router;
