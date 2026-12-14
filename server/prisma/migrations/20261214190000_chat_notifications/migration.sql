-- CreateEnum
CREATE TYPE "TipObavijesti" AS ENUM ('AUKCIJA_ZAVRSENA_PRODAVAC', 'AUKCIJA_POBJEDA', 'AUKCIJA_IZGUBLJENA');

-- CreateTable
CREATE TABLE "Obavijest" (
    "id" TEXT NOT NULL,
    "korisnikId" TEXT NOT NULL,
    "tip" "TipObavijesti" NOT NULL,
    "predmetId" TEXT,
    "razgovorId" TEXT,
    "procitanoAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Obavijest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Razgovor" (
    "id" TEXT NOT NULL,
    "predmetId" TEXT NOT NULL,
    "prodavacId" TEXT NOT NULL,
    "kupacId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Razgovor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Poruka" (
    "id" TEXT NOT NULL,
    "razgovorId" TEXT NOT NULL,
    "posiljateljId" TEXT NOT NULL,
    "sadrzaj" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "procitanoAt" TIMESTAMP(3),
    CONSTRAINT "Poruka_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Obavijest_korisnikId_procitanoAt_idx" ON "Obavijest"("korisnikId", "procitanoAt");

-- CreateIndex
CREATE INDEX "Razgovor_prodavacId_idx" ON "Razgovor"("prodavacId");

-- CreateIndex
CREATE INDEX "Razgovor_kupacId_idx" ON "Razgovor"("kupacId");

-- CreateIndex
CREATE UNIQUE INDEX "Razgovor_predmetId_key" ON "Razgovor"("predmetId");

-- CreateIndex
CREATE INDEX "Poruka_razgovorId_createdAt_idx" ON "Poruka"("razgovorId", "createdAt");

-- AddForeignKey
ALTER TABLE "Obavijest" ADD CONSTRAINT "Obavijest_korisnikId_fkey" FOREIGN KEY ("korisnikId") REFERENCES "Korisnik"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Obavijest" ADD CONSTRAINT "Obavijest_predmetId_fkey" FOREIGN KEY ("predmetId") REFERENCES "Predmet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Obavijest" ADD CONSTRAINT "Obavijest_razgovorId_fkey" FOREIGN KEY ("razgovorId") REFERENCES "Razgovor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Razgovor" ADD CONSTRAINT "Razgovor_predmetId_fkey" FOREIGN KEY ("predmetId") REFERENCES "Predmet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Razgovor" ADD CONSTRAINT "Razgovor_prodavacId_fkey" FOREIGN KEY ("prodavacId") REFERENCES "Korisnik"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Razgovor" ADD CONSTRAINT "Razgovor_kupacId_fkey" FOREIGN KEY ("kupacId") REFERENCES "Korisnik"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Poruka" ADD CONSTRAINT "Poruka_razgovorId_fkey" FOREIGN KEY ("razgovorId") REFERENCES "Razgovor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Poruka" ADD CONSTRAINT "Poruka_posiljateljId_fkey" FOREIGN KEY ("posiljateljId") REFERENCES "Korisnik"("id") ON DELETE CASCADE ON UPDATE CASCADE;
