import 'dotenv/config';
import bcrypt from 'bcrypt';
import { prisma } from '../src/prisma.js';

const jeProdukcija = process.env.NODE_ENV === 'production';
const email = process.env.SEED_ADMIN_EMAIL ?? (jeProdukcija ? null : 'admin@aukcije.hr');
const lozinka = process.env.SEED_ADMIN_LOZINKA ?? (jeProdukcija ? null : 'Aukcije1234!');

if (!email || !lozinka) {
  console.error('Seed preskočen: u produkciji postavi SEED_ADMIN_EMAIL i SEED_ADMIN_LOZINKA.');
  await prisma.$disconnect();
  process.exit(1);
}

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

if (process.env.SEED_DEMO_KORISNIK === 'true') {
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
}

await prisma.kategorija.createMany({
  data: [
    { naziv: 'Elektronika', opis: 'Računala, telefoni i oprema.', ikona: 'laptop' },
    { naziv: 'Glazba', opis: 'Instrumenti i glazbena oprema.', ikona: 'music' },
  ],
  skipDuplicates: true,
});

console.log(`Seed gotov. Admin: ${email}`);
await prisma.$disconnect();
