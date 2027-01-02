import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { parseDueAt } from "@/lib/format";
import { logActivity } from "@/lib/activity";
import { apiUnauthorized, authenticateApiRequest } from "@/lib/api-auth";
import { badRequest } from "@/lib/api-response";
import { classifyDeadline } from "@/lib/status";
import { DeadlineType } from "@/generated/prisma/client";

export async function GET(req: NextRequest) {
  const ctx = await authenticateApiRequest(req);
  if (!ctx) return apiUnauthorized(req);
  const { db } = ctx;

  const withinDays = req.nextUrl.searchParams.get("withinDays");
  const deadlines = await db.deadline.findMany({ orderBy: { dueAt: "asc" } });

  const filtered = withinDays
    ? deadlines.filter((d) => {
        const diffDays = (d.dueAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
        return diffDays <= Number(withinDays);
      })
    : deadlines;

  return NextResponse.json({
    deadlines: filtered.map((d) => ({ ...d, level: classifyDeadline(d.dueAt) })),
  });
}

const createSchema = z.object({
  name: z.string().trim().min(1).max(200),
  type: z.nativeEnum(DeadlineType).optional(),
  dueAt: z.string().min(1),
  projectId: z.string().optional(),
  url: z.string().optional(),
  responsible: z.string().optional(),
  notes: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const ctx = await authenticateApiRequest(req);
  if (!ctx) return apiUnauthorized(req);
  const { db } = ctx;

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.message);

  const dueAt = parseDueAt(parsed.data.dueAt);
  if (!dueAt) return badRequest("dueAt inválida. Use AAAA-MM-DD ou AAAA-MM-DDTHH:mm.");

  const deadline = await db.deadline.create({
    data: { ...parsed.data, dueAt },
  });

  await logActivity(ctx, {
    type: "deadline.created",
    title: `Prazo criado via Hermes: ${deadline.name}`,
    entityType: "deadline",
    entityId: deadline.id,
    projectId: deadline.projectId,
  });

  return NextResponse.json({ deadline }, { status: 201 });
}
