import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { uploadDir } from '../middleware/upload.js';

const VARIJANTE = [
  ['urlMala', 320],
  ['urlSrednja', 640],
  ['urlVelika', 960],
];

/**
 * Od uploadane originalne slike generira tri WebP varijante za prikaz
 * na mobitelu, tabletu i desktopu.
 */
export async function generirajVarijante(file) {
  const osnova = path.parse(file.filename).name;
  const rezultat = {};

  for (const [polje, sirina] of VARIJANTE) {
    const naziv = `${osnova}-${sirina}.webp`;
    await sharp(file.path)
      .rotate()
      .resize({ width: sirina, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(path.join(uploadDir, naziv));

    rezultat[polje] = `/uploads/${naziv}`;
  }

  return rezultat;
}

export async function obrisiSlikuDatoteku(url) {
  if (!url) return;
  await fs
    .unlink(path.join(uploadDir, path.basename(url)))
    .catch(() => {});
}

export async function obrisiSveVarijante(slika) {
  if (!slika) return;

  await Promise.all(
    [slika.url, slika.urlMala, slika.urlSrednja, slika.urlVelika]
      .filter(Boolean)
      .map((url) => obrisiSlikuDatoteku(url)),
  );
}
