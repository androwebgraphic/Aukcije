-- AlterEnum
ALTER TYPE "StatusPredmeta" ADD VALUE 'BLOKIRAN';

-- AlterEnum
ALTER TYPE "TipObavijesti" ADD VALUE 'AUKCIJA_BLOKIRANA';

-- AlterEnum
ALTER TYPE "TipObavijesti" ADD VALUE 'PONUDA_BLOKIRANA';

-- AlterTable
ALTER TABLE "Korisnik"
  ADD COLUMN "blokiran" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "razlogBlokade" TEXT,
  ADD COLUMN "blokiranAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Obavijest" ADD COLUMN "razlog" TEXT;
