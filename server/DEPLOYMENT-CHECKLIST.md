# Deployment checklist — Render + Neon + Object Storage

## 1. Repo i branch

- [ ] Commit sve promjene na `main` branch
- [ ] Push na GitHub
- [ ] Na Renderu deployaj branch `main`
- [ ] Provjeri da je `server/render.yaml` root direktorij `server`

## 2. Neon baza

- [ ] Projekt: `aukcije` (`dark-term-30199059`)
- [ ] Branch: `production` (`br-dry-wave-bg5xp9je`)
- [ ] Region: `aws-eu-central-1`
- [ ] Migracije:

```bash
cd server
npx prisma migrate status
```

- [ ] Zadnja migracija je primijenjena
- [ ] Napravi backup/snapshot baze prije launcha

## 3. Neon Object Storage (slike)

Bucket je definiran u `server/neon.ts`:

```ts
buckets: {
  "aukcije-slike": { access: "public_read" },
},
```

- [ ] Bucket `aukcije-slike` postoji
- [ ] Access: `public_read`
- [ ] U Render env postavi:

```env
S3_BUCKET=aukcije-slike
AWS_REGION=eu-central-1
AWS_ENDPOINT_URL_S3=https://br-dry-wave-bg5xp9je.storage.c-9.eu-central-1.aws.neon.tech
AWS_ACCESS_KEY_ID=<Neon storage credential>
AWS_SECRET_ACCESS_KEY=<Neon storage secret>
```

- [ ] Ne commitaj AWS ključeve
- [ ] Ne kopiraj `.env` u Git

Ako se promijeni Neon branch, promijeni i `AWS_ENDPOINT_URL_S3`, credentials i `S3_BUCKET` prema tom branchu.

## 4. Render environment

Postavi:

```env
NODE_ENV=production
CHAT_ENABLED=true
S3_BUCKET=aukcije-slike
AWS_REGION=eu-central-1
AWS_ENDPOINT_URL_S3=<Neon S3 endpoint>
AWS_ACCESS_KEY_ID=<secret>
AWS_SECRET_ACCESS_KEY=<secret>
DATABASE_URL=<Neon pooled DATABASE_URL>
SESSION_SECRET=<random 32+ znakova>
```

Ne postavljati `SEED_*` osim ako želiš namjerno pokrenuti seed.

## 5. Render servis

- [ ] Build command:

```bash
npm ci && npx prisma generate && cd ../client && npm ci && npm run build
```

- [ ] Start command:

```bash
npx prisma migrate deploy && npm start
```

- [ ] Health check:

```text
/api/health
```

- [ ] Plan: za ozbiljan rad koristi always-on plan; Free spava i cron tada ne radi

## 6. Cron / zatvaranje aukcija

`node-cron` se vrti unutar web servisa.

- [ ] Servis je always-on, ili
- [ ] Postoji vanjski cron/Render Cron Job

Na Render Free planu servis spava, pa se aukcije neće zatvarati dok je servis ugašen.

## 7. Domena i HTTPS

- [ ] Dodaj custom domenu u Render
- [ ] Postavi DNS zapise kod registrara
- [ ] Provjeri HTTPS
- [ ] Provjeri da je `https://<domena>/api/health` dostupan
- [ ] Session cookie je `secure` i radi samo preko HTTPS-a

## 8. Podaci prije launcha

Trenutno stanje baze je očišćeno:

```text
korisnici: 1 (andreassklizovic@gmail.com, ADMIN)
predmeti: 0
razgovori: 0
obavijesti: 0
poruke: 0
```

- [ ] Nema demo računa
- [ ] Nema testnih predmeta
- [ ] Admin račun ima jaku lozinku
- [ ] Ne pokreći `npm run db:seed` u produkciji bez potrebe

## 9. Smoke test nakon deploya

- [ ] Otvori početnu i provjeri brojače
- [ ] Prijavi se kao admin
- [ ] Provjeri kategorije, oznake i korisnike
- [ ] Dodaj predmet sa slikom
- [ ] Provjeri da slika radi preko S3 URL-a
- [ ] Provjeri responzivni prikaz na mobitelu/tabletu/desktopu
- [ ] Daj ponudu s drugim računom
- [ ] Provjeri obavijesti i razgovor nakon završetka aukcije
- [ ] Provjeri blokiranje korisnika i blokiranje njegovih aukcija

## 10. Sigurnost

- [ ] `.env` nije commitan
- [ ] `uploads/` nije commitan
- [ ] `node_modules` nije commitan
- [ ] S3 creds su samo u Render env
- [ ] Admin lozinka nije javna
- [ ] HTTPS je aktivan
- [ ] Provjeri `npm audit` (Prisma CLI ima poznate high nalaze; major upgrade je zasebna odluka)

## 11. Rollback

- [ ] Prije deploya napravi Neon snapshot
- [ ] Render ima prethodni deploy na koji se može vratiti
- [ ] Sačuvaj kopiju `.env` izvan repozitorija
