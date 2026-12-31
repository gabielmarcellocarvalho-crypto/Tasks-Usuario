import type { KnowledgeType } from "@/generated/prisma/client";

export const KNOWLEDGE_TYPE_LABEL: Record<KnowledgeType, string> = {
  DOC: "Documentação",
  PROCESS: "Processo",
  TUTORIAL: "Tutorial",
  CHECKLIST: "Checklist",
  PROMPT: "Prompt",
  NOTE: "Anotação",
  LINK: "Link",
  REFERENCE: "Referência",
  SKILL: "Skill",
  AGENT: "Agente de IA",
  SOLUTION: "Solução",
  TEMPLATE: "Template",
};

/**
 * Types nobody picks anymore: prompts are skills, and solutions and templates
 * are ordinary documents. The API still accepts them and files them here.
 */
const RETIRED_TYPES: Partial<Record<KnowledgeType, KnowledgeType>> = {
  PROMPT: "SKILL",
  SOLUTION: "DOC",
  TEMPLATE: "DOC",
};

export function currentType(type: KnowledgeType): KnowledgeType {
  return RETIRED_TYPES[type] ?? type;
}

export const KNOWLEDGE_TYPES = (Object.keys(KNOWLEDGE_TYPE_LABEL) as KnowledgeType[]).filter(
  (type) => !(type in RETIRED_TYPES),
);

/** Types that have their own page in the Central. The rest stays in Conhecimento. */
export const COLLECTIONS: {
  slug: string;
  label: string;
  type: KnowledgeType;
  hint: string;
  placeholder: string;
}[] = [
  {
    slug: "skills",
    label: "Skills",
    type: "SKILL",
    hint: "Skills e prompts prontos para a IA repetir uma tarefa do mesmo jeito.",
    placeholder: "Cole o prompt ou descreva quando usar, passo a passo e regras",
  },
  {
    slug: "agentes",
    label: "Agentes de IA",
    type: "AGENT",
    hint: "Ficha de cada agente: instruções, ferramentas e versão atual.",
    placeholder: "Objetivo, instruções, ferramentas e versão atual",
  },
  {
    slug: "links",
    label: "Links úteis",
    type: "LINK",
    hint: "Ferramentas, pastas e documentos. Não salve senhas aqui.",
    placeholder: "https://… e para que serve",
  },
];

export const COLLECTION_TYPES = COLLECTIONS.map((c) => c.type);
