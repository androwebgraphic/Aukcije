# Aukcije — backend (Express + Prisma + PostgreSQL)

## Pokretanje

```bash
cp .env.example .env
# uredi DATABASE_URL i SESSION_SECRET

npm install
npx prisma migrate deploy   # ili: npm run db:migrate
npm run db:seed      # admin; demo korisnik samo ako je SEED_DEMO_KORISNIK=true
npm run dev
```

API: `http://localhost:3000`  
Health: `GET /api/health`

## Rute

### Auth
- `POST /api/auth/registracija`
- `POST /api/auth/prijava`
- `GET /api/auth/me`
- `POST /api/auth/odjava`

### Obavijesti i razgovori

- `GET /api/obavijesti`
- `GET /api/obavijesti/broj`
- `PATCH /api/obavijesti/:id/procitano`
- `GET /api/razgovori`
- `GET /api/razgovori/:id`
- `POST /api/razgovori/:id/poruke`
- `PATCH /api/razgovori/:id/procitano`

### Slike

Upload slike generira WebP varijante:

- `url` — original
- `urlMala` — 320 px (mobitel)
- `urlSrednja` — 640 px (tablet)
- `urlVelika` — 960 px (desktop)

Frontend koristi `srcset` i `sizes`, a CSS mijenja visinu prikaza po breakpointima.

Razgovor se otvara samo nakon završetka aukcije, isključivo između
prodavača i pobjednika. Javni API ne vraća imena ni emailove korisnika.

U developmentu su obavijesti i chat isključeni (`CHAT_ENABLED=false`), a u
produkciji uključeni (`CHAT_ENABLED=true`).

### Kategorije
- `GET /api/kategorije`
- `GET /api/kategorije/:id`
- `POST /api/kategorije` (admin)
- `PUT /api/kategorije/:id` (admin)
- `DELETE /api/kategorije/:id` (admin)

### Korisnici
- `GET /api/korisnici` (admin)
- `GET /api/korisnici/:id` (admin)
- `POST /api/korisnici` (admin)
- `PUT /api/korisnici/:id` (admin)
- `PUT /api/korisnici/:id/lozinka` (admin)
- `DELETE /api/korisnici/:id` (admin, brisanje ili deaktivacija)
- `POST /api/korisnici/:id/blokiraj` (admin, blokada uz razlog; blokira aktivne aukcije i obavještava ponuđače)

### Oznake
- `GET /api/oznake`
- `GET /api/oznake/:id`
- `POST /api/oznake` (prijavljeni)
- `PUT /api/oznake/:id` (admin)
- `DELETE /api/oznake/:id` (admin)

### Predmeti
- `GET /api/predmeti?page=1&limit=12&q=&kategorija=&oznaka=&status=&sort=`
- `GET /api/predmeti/:id`
- `POST /api/predmeti` (prijavljeni)
- `PUT /api/predmeti/:id` (vlasnik ili admin)
- `DELETE /api/predmeti/:id` (vlasnik ili admin)

### Slike
- `POST /api/predmeti/:id/slike` (multipart, polje `slika`)
- `DELETE /api/slike/:id`

Datoteke se spremaju u `uploads/`, a poslužuju na `/uploads/...`.
U produkciji koristi Cloudinary/S3 jer je disk hostinga često privremen.

### Ponude
- `POST /api/predmeti/:id/ponude` (prijavljeni, `{ "iznos": 1200 }` u centima)
- `GET /api/predmeti/:id/ponude`
- `GET /api/moje-ponude`
- `GET /api/moje-aukcije` (vlastite aukcije: naziv, datum objave, istek, status) (prijavljeni)

Ponuda je atomska transakcija (`Serializable`, retry na `P2034`).
Cron svaku minutu zatvara istekle aukcije i postavlja pobjednika.

### Omiljeni i statistika
- `GET /api/omiljeni`
- `POST /api/predmeti/:id/omiljeno`
- `DELETE /api/predmeti/:id/omiljeno`
- `GET /api/statistike` (admin)
- `GET /api/statistike/javno` (javni brojači za početnu)

## Testovi

```bash
npm test
```

Testovi koriste `DATABASE_URL` iz `.env` i čiste svoje podatke po prefiksu.
Ne pokreći ih nad produkcijskom bazom s važnim podacima.

## Deployment

Detaljna checklista: [DEPLOYMENT-CHECKLIST.md](DEPLOYMENT-CHECKLIST.md)

Preporuka: jedan Render/Railway servis + Neon PostgreSQL.

1. Postavi env varijable: `DATABASE_URL`, `SESSION_SECRET`, `NODE_ENV=production`.
2. Build: `npm ci && npx prisma generate`, pa u `../client`: `npm ci && npm run build`.
3. Start: `npm start`.
4. Migracije: `npx prisma migrate deploy` (može u build/start hooku).
5. Health check: `/api/health`.

U produkciji Express poslužuje `client/dist` i radi SPA fallback na `index.html`.
Kolačić je `secure` i traži HTTPS.

### Važno za produkciju

- **Neon:** koristi pooled `DATABASE_URL` (host sadrži `-pooler`) i `sslmode=verify-full`.
- **Uploads:** lokalni `uploads/` na Renderu nije trajan. Za produkciju koristi
  Cloudinary, S3 ili Neon Object Storage.
- **Cron:** `node-cron` radi samo dok je servis pokrenut. Render Free spava,
  pa zatvaranje aukcija neće raditi dok je servis ugašen. Za ozbiljan rad
  koristi plaćeni always-on servis ili vanjski cron/Render Cron Job.

### Lokalni produkcijski test

```bash
cd client && npm run build
cd ../server
NODE_ENV=production npm start
```
