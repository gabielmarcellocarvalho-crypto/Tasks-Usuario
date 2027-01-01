import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  // DATABASE_URL points at the pooled (PgBouncer) endpoint, not the direct
  // one — a personal single-user app doesn't need many real Postgres
  // connections, but every dev-server restart otherwise leaves its old pool
  // dangling until Postgres reaps it, and a low direct-connection cap gets
  // exhausted fast. The pooler multiplexes instead of exhausting it.
  //
  // On Vercel, many serverless instances can each spin up their own pool
  // at once (e.g. right after a deploy) — keep each instance's slice small
  // so a burst of cold starts doesn't pressure the pooler's own connection
  // limit. Locally there's only ever one process, so a few more are fine.
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: process.env.VERCEL ? 1 : 5,
  });
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export const CENTRAL = "central";

// Models that carry their own `space` column.
const OWNED = new Set([
  "Project",
  "Task",
  "Deadline",
  "Integration",
  "Component",
  "KnowledgeItem",
  "Activity",
  "Notification",
  "Event",
  "ApiClient",
  "Mandala",
  "MandalaItem",
  "MandalaReview",
  "Board",
]);

// Models that belong to a space through their parent.
const VIA_PARENT: Record<string, string> = {
  TimeEntry: "task",
  ComponentVersion: "component",
  ComponentUsage: "component",
  MandalaCheck: "item",
};

type Row = Record<string, unknown>;

/** A record may only point at records of its own space. */
async function assertReferences(space: string, data: Row) {
  const checks: Promise<number>[] = [];
  if (typeof data.projectId === "string") {
    checks.push(prisma.project.count({ where: { id: data.projectId, space } }));
  }
  if (typeof data.taskId === "string") {
    checks.push(prisma.task.count({ where: { id: data.taskId, space } }));
  }
  if (typeof data.componentId === "string") {
    checks.push(prisma.component.count({ where: { id: data.componentId, space } }));
  }
  if (typeof data.mandalaId === "string") {
    checks.push(prisma.mandala.count({ where: { id: data.mandalaId, space } }));
  }
  if (typeof data.itemId === "string") {
    checks.push(prisma.mandalaItem.count({ where: { id: data.itemId, space } }));
  }
  if ((await Promise.all(checks)).includes(0)) {
    throw new Error("Registro relacionado não encontrado neste espaço.");
  }
}

/**
 * Database client locked to one space ("gabriel", "pedro" or "central").
 * Every query is filtered and every new row is stamped here, in one place, so
 * no page or action can read another person's data by forgetting a filter.
 * App code gets it from getContext(); do not use `prisma` directly there.
 */
export function forSpace(space: string) {
  return prisma.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          const parent = VIA_PARENT[model];
          if (!OWNED.has(model) && !parent) throw new Error(`${model} não pertence a um espaço.`);

          const next = { ...(args as Row) };
          if (operation === "upsert" || operation.endsWith("AndReturn")) {
            throw new Error(`${operation} não é suportado em forSpace().`);
          }
          if (operation === "create" || operation === "createMany") {
            const rows = (Array.isArray(next.data) ? next.data : [next.data]) as Row[];
            await Promise.all(rows.map((row) => assertReferences(space, row)));
            const stamped = parent ? rows : rows.map((row) => ({ ...row, space }));
            next.data = Array.isArray(next.data) ? stamped : stamped[0];
          } else {
            const where = (next.where ?? {}) as Row;
            const own = parent ? { [parent]: { space } } : { space };
            const and = where.AND === undefined ? [] : [where.AND].flat();
            next.where = { ...where, AND: [...and, own] };
            if (next.data) await assertReferences(space, next.data as Row);
          }
          return query(next as typeof args);
        },
      },
    },
  });
}

export type SpaceDb = ReturnType<typeof forSpace>;
