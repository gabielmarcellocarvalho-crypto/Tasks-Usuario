-- Gabriel asked for all of his knowledge and library to live in the Central.
-- Rows are moved, not copied: code versions and preview images go along.
-- Pedro's rows are left alone; publishing them is his decision.

-- Keeps what is needed to undo the move (ids and the project each one had).
INSERT INTO "Activity" ("id", "space", "type", "title", "description", "actor")
SELECT gen_random_uuid()::text, 'gabriel', 'central.moved',
       'Conhecimento e biblioteca movidos para a Central',
       json_build_object(
         'knowledge', (SELECT json_agg(json_build_object('id', "id", 'type', "type", 'projectId', "projectId"))
                       FROM "KnowledgeItem" WHERE "space" = 'gabriel'),
         'components', (SELECT json_agg("id") FROM "Component" WHERE "space" = 'gabriel')
       )::text,
       'Gabriel'
WHERE EXISTS (SELECT 1 FROM "KnowledgeItem" WHERE "space" = 'gabriel')
   OR EXISTS (SELECT 1 FROM "Component" WHERE "space" = 'gabriel');

-- The SKILL type did not exist until today, so older skills were saved under
-- generic types. Recognize them by title, tag or SKILL.md frontmatter.
UPDATE "KnowledgeItem" SET "type" = 'SKILL'
WHERE "space" = 'gabriel'
  AND "type" IN ('DOC', 'PROCESS', 'TUTORIAL', 'NOTE', 'REFERENCE')
  AND ("title" ~* '\mskills?\M'
       OR "tags" ~* '"skills?"'
       OR "content" ~ '^\s*---\s*\n(name|description):');

-- Projects are private, so the link to them does not follow into the Central.
UPDATE "KnowledgeItem" SET "space" = 'central', "projectId" = NULL WHERE "space" = 'gabriel';
UPDATE "Component" SET "space" = 'central' WHERE "space" = 'gabriel';
