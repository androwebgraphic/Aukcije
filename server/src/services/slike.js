import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { env } from '../config/env.js';
import { uploadDir } from '../middleware/upload.js';

const VARIJANTE = [
  ['urlMala', 320],
  ['urlSrednja', 640],
  ['urlVelika', 960],
];

function jeS3Konfiguriran() {
  return Boolean(
    env.S3_BUCKET &&
      env.AWS_ENDPOINT_URL_S3 &&
      env.AWS_ACCESS_KEY_ID &&
      env.AWS_SECRET_ACCESS_KEY &&
      env.AWS_REGION,
  );
}

function s3Klijent() {
  return new S3Client({
    region: env.AWS_REGION,
    endpoint: env.AWS_ENDPOINT_URL_S3,
    forcePathStyle: true,
    credentials: {
      accessKeyId: env.AWS_ACCESS_KEY_ID,
      secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
    },
  });
}

function javniUrl(kljuc) {
  const endpoint = env.AWS_ENDPOINT_URL_S3.replace(/\/$/, '');
  return `${endpoint}/${env.S3_BUCKET}/${kljuc}`;
}

function kljucIzUrl(url) {
  if (!url || !env.AWS_ENDPOINT_URL_S3 || !env.S3_BUCKET) return null;

  const predznak = `${env.AWS_ENDPOINT_URL_S3.replace(/\/$/, '')}/${env.S3_BUCKET}/`;
  if (!url.startsWith(predznak)) return null;

  return decodeURIComponent(url.slice(predznak.length));
}

async function uploadNaS3(kljuc, buffer, contentType) {
  await s3Klijent().send(
    new PutObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: kljuc,
      Body: buffer,
      ContentType: contentType,
      CacheControl: 'public, max-age=31536000, immutable',
    }),
  );
}

/**
 * Od uploadane originalne slike generira tri WebP varijante za prikaz
 * na mobitelu, tabletu i desktopu. Ako je Neon Object Storage konfiguriran,
 * sve datoteke idu u bucket; inače se koristi lokalni uploads/.
 */
export async function generirajVarijante(file, predmetId) {
  if (env.S3_BUCKET && !jeS3Konfiguriran()) {
    throw new Error(
      'S3_BUCKET je postavljen, ali nedostaju AWS_REGION, AWS_ENDPOINT_URL_S3 ili AWS credentials',
    );
  }

  const osnova = path.parse(file.filename).name;
  const rezultat = {};

  if (jeS3Konfiguriran()) {
    const osnovaKljuca = `predmeti/${predmetId}/${osnova}`;
    const ekstenzija = path.extname(file.filename);

    await uploadNaS3(
      `${osnovaKljuca}${ekstenzija}`,
      await fs.readFile(file.path),
      file.mimetype,
    );
    rezultat.url = javniUrl(`${osnovaKljuca}${ekstenzija}`);

    for (const [polje, sirina] of VARIJANTE) {
      const kljuc = `${osnovaKljuca}-${sirina}.webp`;
      const buffer = await sharp(file.path)
        .rotate()
        .resize({ width: sirina, withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();

      await uploadNaS3(kljuc, buffer, 'image/webp');
      rezultat[polje] = javniUrl(kljuc);
    }

    await fs.unlink(file.path).catch(() => {});
    return rezultat;
  }

  rezultat.url = `/uploads/${file.filename}`;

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

  if (url.startsWith('/uploads/')) {
    await fs
      .unlink(path.join(uploadDir, path.basename(url)))
      .catch(() => {});
    return;
  }

  const kljuc = kljucIzUrl(url);
  if (kljuc && jeS3Konfiguriran()) {
    await s3Klijent()
      .send(
        new DeleteObjectCommand({
          Bucket: env.S3_BUCKET,
          Key: kljuc,
        }),
      )
      .catch(() => {});
  }
}

export async function obrisiSveVarijante(slika) {
  if (!slika) return;

  await Promise.all(
    [slika.url, slika.urlMala, slika.urlSrednja, slika.urlVelika]
      .filter(Boolean)
      .map((url) => obrisiSlikuDatoteku(url)),
  );
}
