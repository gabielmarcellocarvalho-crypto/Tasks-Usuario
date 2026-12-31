-- Prompts and skills are the same thing here: one tab, one type.
UPDATE "KnowledgeItem" SET "type" = 'SKILL' WHERE "type" = 'PROMPT';

-- Soluções and Templates lost their tabs; anything saved there stays reachable
-- in Conhecimento.
UPDATE "KnowledgeItem" SET "type" = 'DOC' WHERE "type" IN ('SOLUTION', 'TEMPLATE');

-- The audit prompt that was filed under Conhecimento. With more than one
-- "audit" document, only those that read like a prompt are moved.
UPDATE "KnowledgeItem" SET "type" = 'SKILL'
WHERE "space" = 'central'
  AND "type" NOT IN ('SKILL', 'AGENT', 'LINK')
  AND "title" ~* 'audit'
  AND (concat_ws(' ', "title", "tags", "content") ~* '\mprompt|você é|aja como|atue como'
       OR (SELECT count(*) FROM "KnowledgeItem"
           WHERE "space" = 'central' AND "type" NOT IN ('SKILL', 'AGENT', 'LINK')
             AND "title" ~* 'audit') = 1);
