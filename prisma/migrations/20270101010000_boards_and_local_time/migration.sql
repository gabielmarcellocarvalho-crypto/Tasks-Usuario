-- Brainstorming: whiteboards with mind maps and workflows.
CREATE TYPE "BoardKind" AS ENUM ('MINDMAP', 'WORKFLOW', 'BLANK');

CREATE TABLE "Board" (
    "id" TEXT NOT NULL,
    "space" TEXT NOT NULL DEFAULT '',
    "title" TEXT NOT NULL,
    "kind" "BoardKind" NOT NULL DEFAULT 'BLANK',
    "data" TEXT NOT NULL DEFAULT '{"nodes":[],"edges":[]}',
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Board_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Board_space_idx" ON "Board"("space");

-- Deadlines saved from the form were read as UTC, three hours before the time
-- typed in Brazil. Only those are shifted; the activity log tells which.
UPDATE "Deadline" d SET "dueAt" = d."dueAt" + interval '3 hours'
WHERE EXISTS (
  SELECT 1 FROM "Activity" a
  WHERE a."entityId" = d."id" AND a."entityType" = 'deadline'
    AND (a."title" LIKE 'Prazo criado: %' OR a."type" = 'deadline.updated')
);

-- Deadlines Hermes sent as a plain date landed on UTC midnight, the evening
-- before in Brazil. They mean the end of that day.
UPDATE "Deadline" d SET "dueAt" = d."dueAt" + interval '1 day 2 hours 59 minutes'
WHERE d."dueAt"::time = '00:00:00'
  AND EXISTS (
    SELECT 1 FROM "Activity" a
    WHERE a."entityId" = d."id" AND a."title" LIKE 'Prazo criado via Hermes: %'
  )
  AND NOT EXISTS (
    SELECT 1 FROM "Activity" a
    WHERE a."entityId" = d."id" AND a."type" = 'deadline.updated'
  );
