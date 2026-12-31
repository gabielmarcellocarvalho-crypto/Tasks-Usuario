-- Everything that already exists belongs to Gabriel. New rows get their space
-- from the app; the empty default is a space nobody can open.
ALTER TABLE "Project" ADD COLUMN "space" TEXT NOT NULL DEFAULT 'gabriel';
ALTER TABLE "Project" ALTER COLUMN "space" SET DEFAULT '';
CREATE INDEX "Project_space_idx" ON "Project"("space");
ALTER TABLE "Task" ADD COLUMN "space" TEXT NOT NULL DEFAULT 'gabriel';
ALTER TABLE "Task" ALTER COLUMN "space" SET DEFAULT '';
CREATE INDEX "Task_space_idx" ON "Task"("space");
ALTER TABLE "Deadline" ADD COLUMN "space" TEXT NOT NULL DEFAULT 'gabriel';
ALTER TABLE "Deadline" ALTER COLUMN "space" SET DEFAULT '';
CREATE INDEX "Deadline_space_idx" ON "Deadline"("space");
ALTER TABLE "Integration" ADD COLUMN "space" TEXT NOT NULL DEFAULT 'gabriel';
ALTER TABLE "Integration" ALTER COLUMN "space" SET DEFAULT '';
CREATE INDEX "Integration_space_idx" ON "Integration"("space");
ALTER TABLE "Component" ADD COLUMN "space" TEXT NOT NULL DEFAULT 'gabriel';
ALTER TABLE "Component" ALTER COLUMN "space" SET DEFAULT '';
CREATE INDEX "Component_space_idx" ON "Component"("space");
ALTER TABLE "KnowledgeItem" ADD COLUMN "space" TEXT NOT NULL DEFAULT 'gabriel';
ALTER TABLE "KnowledgeItem" ALTER COLUMN "space" SET DEFAULT '';
CREATE INDEX "KnowledgeItem_space_idx" ON "KnowledgeItem"("space");
ALTER TABLE "Activity" ADD COLUMN "space" TEXT NOT NULL DEFAULT 'gabriel';
ALTER TABLE "Activity" ALTER COLUMN "space" SET DEFAULT '';
CREATE INDEX "Activity_space_idx" ON "Activity"("space");
ALTER TABLE "Notification" ADD COLUMN "space" TEXT NOT NULL DEFAULT 'gabriel';
ALTER TABLE "Notification" ALTER COLUMN "space" SET DEFAULT '';
CREATE INDEX "Notification_space_idx" ON "Notification"("space");
ALTER TABLE "Event" ADD COLUMN "space" TEXT NOT NULL DEFAULT 'gabriel';
ALTER TABLE "Event" ALTER COLUMN "space" SET DEFAULT '';
CREATE INDEX "Event_space_idx" ON "Event"("space");
ALTER TABLE "ApiClient" ADD COLUMN "space" TEXT NOT NULL DEFAULT 'gabriel';
ALTER TABLE "ApiClient" ALTER COLUMN "space" SET DEFAULT '';
CREATE INDEX "ApiClient_space_idx" ON "ApiClient"("space");

ALTER TABLE "Activity" ADD COLUMN "actor" TEXT;

ALTER TYPE "KnowledgeType" ADD VALUE 'SKILL';
ALTER TYPE "KnowledgeType" ADD VALUE 'AGENT';
ALTER TYPE "KnowledgeType" ADD VALUE 'SOLUTION';
ALTER TYPE "KnowledgeType" ADD VALUE 'TEMPLATE';

CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT,
    "sessionVersion" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

INSERT INTO "User" ("id", "name") VALUES ('gabriel', 'Gabriel'), ('pedro', 'Pedro');
