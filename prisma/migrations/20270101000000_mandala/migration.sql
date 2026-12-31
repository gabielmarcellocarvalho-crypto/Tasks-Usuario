CREATE TYPE "GoalFrequency" AS ENUM ('DAILY', 'WEEKLY', 'MONTHLY', 'ONCE');

CREATE TABLE "Mandala" (
    "id" TEXT NOT NULL,
    "space" TEXT NOT NULL DEFAULT '',
    "year" INTEGER NOT NULL,
    "goal" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Mandala_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MandalaItem" (
    "id" TEXT NOT NULL,
    "space" TEXT NOT NULL DEFAULT '',
    "mandalaId" TEXT NOT NULL,
    "area" INTEGER NOT NULL,
    "slot" INTEGER NOT NULL,
    "title" TEXT NOT NULL DEFAULT '',
    "frequency" "GoalFrequency" NOT NULL DEFAULT 'WEEKLY',
    "target" INTEGER NOT NULL DEFAULT 1,
    "startedOn" TEXT,

    CONSTRAINT "MandalaItem_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MandalaCheck" (
    "id" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "day" TEXT NOT NULL,

    CONSTRAINT "MandalaCheck_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MandalaReview" (
    "id" TEXT NOT NULL,
    "space" TEXT NOT NULL DEFAULT '',
    "mandalaId" TEXT NOT NULL,
    "month" INTEGER NOT NULL,
    "worked" TEXT NOT NULL DEFAULT '',
    "adjust" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MandalaReview_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Mandala_space_year_key" ON "Mandala"("space", "year");
CREATE UNIQUE INDEX "MandalaItem_mandalaId_area_slot_key" ON "MandalaItem"("mandalaId", "area", "slot");
CREATE INDEX "MandalaItem_space_idx" ON "MandalaItem"("space");
CREATE UNIQUE INDEX "MandalaCheck_itemId_day_key" ON "MandalaCheck"("itemId", "day");
CREATE UNIQUE INDEX "MandalaReview_mandalaId_month_key" ON "MandalaReview"("mandalaId", "month");
CREATE INDEX "MandalaReview_space_idx" ON "MandalaReview"("space");

ALTER TABLE "MandalaItem" ADD CONSTRAINT "MandalaItem_mandalaId_fkey" FOREIGN KEY ("mandalaId") REFERENCES "Mandala"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MandalaCheck" ADD CONSTRAINT "MandalaCheck_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "MandalaItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MandalaReview" ADD CONSTRAINT "MandalaReview_mandalaId_fkey" FOREIGN KEY ("mandalaId") REFERENCES "Mandala"("id") ON DELETE CASCADE ON UPDATE CASCADE;
