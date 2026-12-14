-- CreateEnum
CREATE TYPE "Uloga" AS ENUM ('ADMIN', 'KORISNIK');

-- CreateEnum
CREATE TYPE "StatusPredmeta" AS ENUM ('AKTIVAN', 'ZAVRSEN', 'OTKAZAN');

-- CreateTable
CREATE TABLE "Korisnik" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "lozinkaHash" TEXT NOT NULL,
    "ime" TEXT NOT NULL,
    "uloga" "Uloga" NOT NULL DEFAULT 'KORISNIK',
    "aktivan" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Korisnik_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Kategorija" (
    "id" TEXT NOT NULL,
    "naziv" TEXT NOT NULL,
    "opis" TEXT NOT NULL,
    "ikona" TEXT,

    CONSTRAINT "Kategorija_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Oznaka" (
    "id" TEXT NOT NULL,
    "naziv" TEXT NOT NULL,

    CONSTRAINT "Oznaka_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Predmet" (
    "id" TEXT NOT NULL,
    "naziv" TEXT NOT NULL,
    "opis" TEXT NOT NULL,
    "pocetnaCijena" INTEGER NOT NULL,
    "trenutnaCijena" INTEGER NOT NULL,
    "minimalniKorak" INTEGER NOT NULL DEFAULT 100,
    "stanje" TEXT,
    "godinaNastanka" INTEGER,
    "dodano" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "zavrsava" TIMESTAMP(3) NOT NULL,
    "status" "StatusPredmeta" NOT NULL DEFAULT 'AKTIVAN',
    "zatvoreno" TIMESTAMP(3),
    "vlasnikId" TEXT NOT NULL,
    "kategorijaId" TEXT NOT NULL,
    "pobjednikId" TEXT,

    CONSTRAINT "Predmet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OznakaPredmeta" (
    "predmetId" TEXT NOT NULL,
    "oznakaId" TEXT NOT NULL,

    CONSTRAINT "OznakaPredmeta_pkey" PRIMARY KEY ("predmetId","oznakaId")
);

-- CreateTable
CREATE TABLE "SlikaPredmeta" (
    "id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "pozicija" INTEGER NOT NULL DEFAULT 0,
    "predmetId" TEXT NOT NULL,

    CONSTRAINT "SlikaPredmeta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ponuda" (
    "id" TEXT NOT NULL,
    "iznos" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "predmetId" TEXT NOT NULL,
    "korisnikId" TEXT NOT NULL,

    CONSTRAINT "Ponuda_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Omiljeni" (
    "korisnikId" TEXT NOT NULL,
    "predmetId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Omiljeni_pkey" PRIMARY KEY ("korisnikId","predmetId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Korisnik_email_key" ON "Korisnik"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Kategorija_naziv_key" ON "Kategorija"("naziv");

-- CreateIndex
CREATE INDEX "Predmet_status_zavrsava_idx" ON "Predmet"("status", "zavrsava");

-- CreateIndex
CREATE INDEX "Predmet_kategorijaId_status_zavrsava_idx" ON "Predmet"("kategorijaId", "status", "zavrsava");

-- CreateIndex
CREATE INDEX "Predmet_vlasnikId_idx" ON "Predmet"("vlasnikId");

-- CreateIndex
CREATE INDEX "Predmet_pobjednikId_idx" ON "Predmet"("pobjednikId");

-- CreateIndex
CREATE INDEX "SlikaPredmeta_predmetId_idx" ON "SlikaPredmeta"("predmetId");

-- CreateIndex
CREATE INDEX "Ponuda_predmetId_iznos_idx" ON "Ponuda"("predmetId", "iznos");

-- CreateIndex
CREATE INDEX "Ponuda_korisnikId_createdAt_idx" ON "Ponuda"("korisnikId", "createdAt");

-- AddForeignKey
ALTER TABLE "Predmet" ADD CONSTRAINT "Predmet_vlasnikId_fkey" FOREIGN KEY ("vlasnikId") REFERENCES "Korisnik"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Predmet" ADD CONSTRAINT "Predmet_kategorijaId_fkey" FOREIGN KEY ("kategorijaId") REFERENCES "Kategorija"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Predmet" ADD CONSTRAINT "Predmet_pobjednikId_fkey" FOREIGN KEY ("pobjednikId") REFERENCES "Korisnik"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OznakaPredmeta" ADD CONSTRAINT "OznakaPredmeta_predmetId_fkey" FOREIGN KEY ("predmetId") REFERENCES "Predmet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OznakaPredmeta" ADD CONSTRAINT "OznakaPredmeta_oznakaId_fkey" FOREIGN KEY ("oznakaId") REFERENCES "Oznaka"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SlikaPredmeta" ADD CONSTRAINT "SlikaPredmeta_predmetId_fkey" FOREIGN KEY ("predmetId") REFERENCES "Predmet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ponuda" ADD CONSTRAINT "Ponuda_predmetId_fkey" FOREIGN KEY ("predmetId") REFERENCES "Predmet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ponuda" ADD CONSTRAINT "Ponuda_korisnikId_fkey" FOREIGN KEY ("korisnikId") REFERENCES "Korisnik"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Omiljeni" ADD CONSTRAINT "Omiljeni_korisnikId_fkey" FOREIGN KEY ("korisnikId") REFERENCES "Korisnik"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Omiljeni" ADD CONSTRAINT "Omiljeni_predmetId_fkey" FOREIGN KEY ("predmetId") REFERENCES "Predmet"("id") ON DELETE CASCADE ON UPDATE CASCADE;
