import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { apiUnauthorized, authenticateApiRequest } from "@/lib/api-auth";
import { badRequest, notFound } from "@/lib/api-response";
import { currentType } from "@/lib/knowledge-meta";
import { KnowledgeType } from "@/generated/prisma/client";

// Strict, so a misspelled field is reported instead of silently ignored —
// otherwise the agent would get a 200 for an edit that never happened.
const updateSchema = z
  .strictObject({
    title: z.string().trim().min(1).max(200).optional(),
    content: z.string().max(50000).optional(),
    type: z.nativeEnum(KnowledgeType).transform(currentType).optional(),
    tags: z.array(z.string().trim().min(1)).optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "Envie ao menos um campo: title, content, type ou tags.",
  });

export async function GET(req: NextRequest, route: RouteContext<"/api/v1/knowledge/[id]">) {
  const ctx = await authenticateApiRequest(req, { central: "always" });
  if (!ctx) return apiUnauthorized(req);
  const { db } = ctx;

  const { id } = await route.params;
  const item = await db.knowledgeItem.findUnique({ where: { id } });
  if (!item) return notFound();
  return NextResponse.json({ knowledge: item });
}

// PATCH /api/v1/knowledge/:id — edits an existing document in place. Only the
// fields sent are changed; `content` replaces the whole text.
export async function PATCH(req: NextRequest, route: RouteContext<"/api/v1/knowledge/[id]">) {
  const ctx = await authenticateApiRequest(req, { central: "always" });
  if (!ctx) return apiUnauthorized(req);
  const { db } = ctx;

  const { id } = await route.params;
  const body = await req.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.message);

  const existing = await db.knowledgeItem.findUnique({ where: { id } });
  if (!existing) return notFound();

  const { tags, ...fields } = parsed.data;
  const item = await db.knowledgeItem.update({
    where: { id },
    data: { ...fields, tags: tags ? JSON.stringify(tags) : undefined },
  });

  await logActivity(ctx, {
    type: "knowledge.updated",
    title: `Documento atualizado via Hermes: ${item.title}`,
    entityType: "knowledge",
    entityId: item.id,
  });

  return NextResponse.json({ knowledge: item });
}
