import fs from 'node:fs/promises';
import path from 'node:path';
import { Router } from 'express';
import { prisma } from '../prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { upload, uploadDir } from '../middleware/upload.js';

const router = Router();

async function obrisiDatoteku(url) {
  if (!url) return;

  const ime = path.basename(url);
  await fs.unlink(path.join(uploadDir, ime)).catch(() => {});
}

// POST /api/predmeti/:id/slike — multipart/form-data, polje "slika"
router.post('/predmeti/:id/slike', requireAuth, upload.single('slika'), async (req, res) => {
  const predmet = await prisma.predmet.findUnique({
    where: { id: req.params.id },
    select: { id: true, vlasnikId: true },
  });

  if (!predmet) {
    if (req.file) await obrisiDatoteku(`/uploads/${req.file.filename}`);
    return res.status(404).json({ success: false, message: 'Predmet ne postoji' });
  }

  if (predmet.vlasnikId !== req.korisnik.id && req.korisnik.uloga !== 'ADMIN') {
    if (req.file) await obrisiDatoteku(`/uploads/${req.file.filename}`);
    return res.status(403).json({ success: false, message: 'Možeš dodavati slike samo svom predmetu' });
  }

  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Nedostaje datoteka "slika"' });
  }

  const url = `/uploads/${req.file.filename}`;
  const slika = await prisma.slikaPredmeta.create({
    data: { url, predmetId: req.params.id },
  });

  res.status(201).json({ success: true, data: slika });
});

// DELETE /api/slike/:id
router.delete('/slike/:id', requireAuth, async (req, res) => {
  const slika = await prisma.slikaPredmeta.findUnique({
    where: { id: req.params.id },
    include: { predmet: { select: { vlasnikId: true } } },
  });

  if (!slika) {
    return res.status(404).json({ success: false, message: 'Slika ne postoji' });
  }

  if (slika.predmet.vlasnikId !== req.korisnik.id && req.korisnik.uloga !== 'ADMIN') {
    return res.status(403).json({ success: false, message: 'Možeš brisati slike samo svom predmetu' });
  }

  await prisma.slikaPredmeta.delete({ where: { id: req.params.id } });
  await obrisiDatoteku(slika.url);

  res.json({ success: true, message: 'Slika je obrisana' });
});

export default router;
