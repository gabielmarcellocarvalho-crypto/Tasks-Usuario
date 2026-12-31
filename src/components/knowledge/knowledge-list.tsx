import { getContext } from "@/lib/auth";
import { CreateKnowledgeDialog } from "@/components/knowledge/create-knowledge-dialog";
import { KnowledgeItemRow } from "@/components/knowledge/knowledge-item-row";
import { Input } from "@/components/ui/input";
import type { KnowledgeType, Prisma } from "@/generated/prisma/client";

export async function KnowledgeList({
  q,
  type,
  hint,
  empty,
  create,
}: {
  q?: string;
  type?: Prisma.KnowledgeItemWhereInput["type"];
  hint?: string;
  empty: string;
  create?: { type: KnowledgeType; label: string; placeholder: string };
}) {
  const { db, central } = await getContext();
  const contains = q?.trim() ? { contains: q.trim(), mode: "insensitive" as const } : undefined;

  const [items, projects] = await Promise.all([
    db.knowledgeItem.findMany({
      where: {
        type,
        OR: contains ? [{ title: contains }, { content: contains }, { tags: contains }] : undefined,
      },
      orderBy: { updatedAt: "desc" },
      include: { project: { select: { name: true } } },
    }),
    db.project.findMany({
      where: { status: { not: "ARCHIVED" } },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  return (
    <div className="flex flex-col gap-4">
      {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <form className="min-w-0 flex-1 sm:max-w-xs">
          <Input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Buscar por título, texto ou tag"
            aria-label="Buscar"
          />
        </form>
        {central ? <CreateKnowledgeDialog projects={projects} {...create} /> : null}
      </div>
      <p className="text-xs text-muted-foreground">
        {items.length} {items.length === 1 ? "item" : "itens"}
      </p>

      {items.length === 0 ? (
        <div className="rounded-lg border border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          {contains ? "Nada encontrado para essa busca." : empty}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <KnowledgeItemRow
              key={item.id}
              projects={projects}
              central={central}
              item={{
                id: item.id,
                title: item.title,
                content: item.content,
                type: item.type,
                tags: JSON.parse(item.tags || "[]"),
                projectId: item.projectId,
                projectName: item.project?.name,
                updatedAt: item.updatedAt.toISOString(),
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
