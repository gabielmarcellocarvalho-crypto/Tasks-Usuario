import { notFound, redirect } from "next/navigation";
import { getContext } from "@/lib/auth";
import { KnowledgeList } from "@/components/knowledge/knowledge-list";
import { COLLECTIONS, KNOWLEDGE_TYPE_LABEL } from "@/lib/knowledge-meta";

// The Central's collections: /skills, /prompts, /agentes, /solucoes, ...
export default async function ColecaoPage({
  params,
  searchParams,
}: {
  params: Promise<{ colecao: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { central } = await getContext();
  const { colecao } = await params;
  const { q } = await searchParams;

  const collection = COLLECTIONS.find((c) => c.slug === colecao);
  if (!collection) notFound();
  if (!central) redirect("/conhecimento");

  return (
    <KnowledgeList
      key={collection.slug}
      q={q}
      type={collection.type}
      hint={collection.hint}
      empty="Nada por aqui ainda."
      create={{
        type: collection.type,
        label: `Adicionar ${KNOWLEDGE_TYPE_LABEL[collection.type].toLowerCase().replace(" ia", " IA")}`,
        placeholder: collection.placeholder,
      }}
    />
  );
}
