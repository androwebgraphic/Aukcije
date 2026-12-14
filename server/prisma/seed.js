import 'dotenv/config';
import bcrypt from 'bcrypt';
import { prisma } from '../src/prisma.js';

const email = process.env.SEED_ADMIN_EMAIL ?? 'admin@aukcije.hr';
const lozinka = process.env.SEED_ADMIN_LOZINKA ?? 'Aukcije1234!';
const hash = await bcrypt.hash(lozinka, 12);

await prisma.korisnik.upsert({
  where: { email },
  update: {},
  create: {
    email,
    ime: 'Admin',
    lozinkaHash: hash,
    uloga: 'ADMIN',
  },
});

await prisma.korisnik.upsert({
  where: { email: 'korisnik@aukcije.hr' },
  update: {},
  create: {
    email: 'korisnik@aukcije.hr',
    ime: 'Demo korisnik',
    lozinkaHash: hash,
    uloga: 'KORISNIK',
  },
});

await prisma.kategorija.createMany({
  data: [
    { naziv: 'Elektronika', opis: 'Računala, telefoni i oprema.', ikona: 'laptop' },
    { naziv: 'Glazba', opis: 'Instrumenti i glazbena oprema.', ikona: 'music' },
  ],
  skipDuplicates: true,
});

console.log(`Seed gotov. Admin: ${email}`);
await prisma.$disconnect();
