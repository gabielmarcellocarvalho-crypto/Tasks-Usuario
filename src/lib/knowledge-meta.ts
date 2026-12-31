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

export const KNOWLEDGE_TYPES = Object.keys(KNOWLEDGE_TYPE_LABEL) as KnowledgeType[];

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
    hint: "Instruções prontas para a IA repetir uma tarefa do mesmo jeito.",
    placeholder: "Quando usar, passo a passo e regras da skill",
  },
  {
    slug: "prompts",
    label: "Prompts",
    type: "PROMPT",
    hint: "Prompts testados, prontos para copiar.",
    placeholder: "Cole o prompt completo",
  },
  {
    slug: "agentes",
    label: "Agentes de IA",
    type: "AGENT",
    hint: "Ficha de cada agente: instruções, ferramentas e versão atual.",
    placeholder: "Objetivo, instruções, ferramentas e versão atual",
  },
  {
    slug: "solucoes",
    label: "Soluções",
    type: "SOLUTION",
    hint: "Problemas já resolvidos, para ninguém quebrar a cabeça duas vezes.",
    placeholder: "O que aconteceu, a causa e como resolver",
  },
  {
    slug: "templates",
    label: "Templates",
    type: "TEMPLATE",
    hint: "Modelos de proposta, briefing, relatório e mensagem.",
    placeholder: "Cole o modelo",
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
