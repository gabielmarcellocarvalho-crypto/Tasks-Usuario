import Link from "next/link";
import { ActivityList } from "@/components/activity/activity-list";
import { StatCard } from "@/components/dashboard/stat-card";
import { getContext } from "@/lib/auth";
import { COLLECTIONS, COLLECTION_TYPES } from "@/lib/knowledge-meta";
import { CENTRAL_NAV_ITEMS } from "@/lib/nav";

export async function CentralHome() {
  const { db } = await getContext();
  const [byType, library, other, recent, activities] = await Promise.all([
    db.knowledgeItem.groupBy({ by: ["type"], _count: true }),
    db.component.count(),
    db.knowledgeItem.count({ where: { type: { notIn: COLLECTION_TYPES } } }),
    db.knowledgeItem.findMany({
      orderBy: { updatedAt: "desc" },
      take: 6,
      select: { id: true, title: true, type: true },
    }),
    db.activity.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
  ]);

  const counts: Record<string, number> = { "/biblioteca": library, "/conhecimento": other };
  for (const c of COLLECTIONS) {
    counts[`/${c.slug}`] = byType.find((row) => row.type === c.type)?._count ?? 0;
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground">
        Espaço compartilhado. Tudo que está aqui é visto e editado por todos.
      </p>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {CENTRAL_NAV_ITEMS.filter((item) => item.href in counts).map((item) => (
          <StatCard
            key={item.href}
            label={item.label}
            value={counts[item.href]}
            icon={item.icon}
            href={item.href}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold">Atualizados recentemente</h2>
          {recent.length === 0 ? (
            <div className="rounded-lg border border-border bg-card px-4 py-8 text-center text-sm text-muted-foreground">
              A Central está vazia. Adicione algo aqui ou envie um card do seu espaço.
            </div>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {recent.map((item) => {
                const collection = COLLECTIONS.find((c) => c.type === item.type);
                return (
                  <li key={item.id}>
                    <Link
                      href={`/${collection?.slug ?? "conhecimento"}?q=${encodeURIComponent(item.title)}`}
                      className="flex items-center justify-between gap-3 rounded-md border border-border/60 bg-card/50 px-3 py-2 text-sm hover:border-border"
                    >
                      <span className="truncate">{item.title}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {collection?.label ?? "Conhecimento"}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold">Quem mexeu</h2>
          <ActivityList
            items={activities.map((a) => ({
              id: a.id,
              type: a.type,
              title: a.title,
              actor: a.actor,
              createdAt: a.createdAt.toISOString(),
            }))}
          />
        </section>
      </div>
    </div>
  );
}
