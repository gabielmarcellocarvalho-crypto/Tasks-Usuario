import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { apiUnauthorized, authenticateApiRequest } from "@/lib/api-auth";
import { badRequest } from "@/lib/api-response";
import { currentType } from "@/lib/knowledge-meta";
import { KnowledgeType } from "@/generated/prisma/client";

export async function GET(req: NextRequest) {
  const ctx = await authenticateApiRequest(req, { central: "always" });
  if (!ctx) return apiUnauthorized(req);
  const { db } = ctx;

  const type = req.nextUrl.searchParams.get("type");
  if (type && !Object.hasOwn(KnowledgeType, type)) return badRequest("Tipo inválido.");

  const items = await db.knowledgeItem.findMany({
    where: { type: type ? currentType(type as KnowledgeType) : undefined },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json({ knowledge: items });
}

const createSchema = z.object({
  title: z.string().trim().min(1).max(200),
  content: z.string().max(50000).optional(),
  type: z.nativeEnum(KnowledgeType).transform(currentType).optional(),
  tags: z.array(z.string().trim().min(1)).optional(),
});

export async function POST(req: NextRequest) {
  const ctx = await authenticateApiRequest(req, { central: "always" });
  if (!ctx) return apiUnauthorized(req);
  const { db } = ctx;

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.message);

  const item = await db.knowledgeItem.create({
    data: {
      ...parsed.data,
      content: parsed.data.content ?? "",
      tags: JSON.stringify(parsed.data.tags ?? []),
    },
  });

  await logActivity(ctx, {
    type: "knowledge.created",
    title: `Documento criado via Hermes: ${item.title}`,
    entityType: "knowledge",
    entityId: item.id,
  });

  return NextResponse.json({ knowledge: item }, { status: 201 });
}
