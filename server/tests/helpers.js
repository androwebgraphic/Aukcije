import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/prisma.js';

export const api = request(app);
export const PREFIX = `test-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

let seq = 0;

export function testEmail(ime) {
  seq += 1;
  return `${PREFIX}-${ime}-${seq}@example.com`;
}

export async function registerAgent(ime, uloga = 'KORISNIK') {
  const email = testEmail(ime);
  const lozinka = 'Test1234!';
  const agent = request.agent(app);

  await agent
    .post('/api/auth/registracija')
    .send({ ime, email, lozinka })
    .expect(201);

  if (uloga === 'ADMIN') {
    await prisma.korisnik.update({
      where: { email },
      data: { uloga: 'ADMIN' },
    });
  }

  await agent
    .post('/api/auth/prijava')
    .send({ email, lozinka })
    .expect(200);

  return { agent, email, lozinka };
}

export async function cleanup() {
  await prisma.predmet.deleteMany({
    where: { vlasnik: { email: { startsWith: PREFIX } } },
  });
  await prisma.kategorija.deleteMany({
    where: { naziv: { startsWith: PREFIX } },
  });
  await prisma.oznaka.deleteMany({
    where: { naziv: { startsWith: PREFIX } },
  });
  await prisma.korisnik.deleteMany({
    where: { email: { startsWith: PREFIX } },
  });
}
