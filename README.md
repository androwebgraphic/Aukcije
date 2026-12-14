# Aukcije

Online aukcije kolekcionarskih predmeta.

## Struktura

```text
client/   React + Vite frontend
server/   Express + Prisma backend
```

## Pokretanje

Backend:

```bash
cd server
npm install
npm run db:seed
npm run dev
```

Frontend:

```bash
cd client
npm install
npm run dev
```

Detalji o API-ju, bazama i deploymentu su u [server/README.md](server/README.md).
