import { redirect } from "next/navigation";
import { getContext } from "@/lib/auth";
import { getLeftovers } from "@/lib/private-library";
import { KnowledgeList } from "@/components/knowledge/knowledge-list";
import { COLLECTION_TYPES } from "@/lib/knowledge-meta";

export default async function ConhecimentoPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { central } = await getContext();
  if (!central && !(await getLeftovers()).includes("/conhecimento")) redirect("/");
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
