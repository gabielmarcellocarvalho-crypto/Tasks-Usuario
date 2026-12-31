import { getContext } from "@/lib/auth";
import { KnowledgeList } from "@/components/knowledge/knowledge-list";
import { COLLECTION_TYPES } from "@/lib/knowledge-meta";

export default async function ConhecimentoPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { central } = await getContext();
  const { q } = await searchParams;

  // In the Central, skills, prompts, links etc. have pages of their own.
  return (
    <KnowledgeList
      q={q}
      type={central ? { notIn: COLLECTION_TYPES } : undefined}
      empty="Nenhum documento ainda. Guarde processos, prompts e anotações aqui."
    />
  );
}
