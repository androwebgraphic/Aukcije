import { afterAll, describe, expect, it } from 'vitest';
import { api, cleanup, registerAgent } from './helpers.js';
import { prisma } from '../src/prisma.js';

afterAll(cleanup);

describe('auth i prava', () => {
  it('health radi', async () => {
    const res = await api.get('/api/health').expect(200);
    expect(res.body.success).toBe(true);
  });

  it('registracija, prijava i /me', async () => {
    const { agent, email } = await registerAgent('korisnik');

    const me = await agent.get('/api/auth/me').expect(200);
    expect(me.body.data.email).toBe(email);
    expect(me.body.data.uloga).toBe('KORISNIK');
  });

  it('običan korisnik ne može na admin rutu', async () => {
    const { agent } = await registerAgent('obicni');
    await agent.get('/api/korisnici').expect(403);
  });

  it('admin vidi korisnike bez lozinkaHash', async () => {
    const { agent } = await registerAgent('admin', 'ADMIN');
    const res = await agent.get('/api/korisnici').expect(200);

    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.data[0].lozinkaHash).toBeUndefined();
  });

  it('neprijavljeni ne može na /me', async () => {
    await api.get('/api/auth/me').expect(401);
  });

  it('duplikat emaila vraća 409', async () => {
    const email = `test-${Date.now()}@example.com`;
    const tijelo = { ime: 'Dup', email, lozinka: 'Test1234!' };

    await api.post('/api/auth/registracija').send(tijelo).expect(201);
    await api.post('/api/auth/registracija').send(tijelo).expect(409);

    await prisma.korisnik.deleteMany({ where: { email } });
  });
});
