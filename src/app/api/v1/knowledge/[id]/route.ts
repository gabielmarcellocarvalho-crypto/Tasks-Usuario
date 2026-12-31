import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { authenticateApiRequest } from "@/lib/api-auth";
import { unauthorized, badRequest, notFound } from "@/lib/api-response";
import { KnowledgeType } from "@/generated/prisma/client";

// Strict, so a misspelled field is reported instead of silently ignored —
// otherwise the agent would get a 200 for an edit that never happened.
const updateSchema = z
  .strictObject({
    title: z.string().trim().min(1).max(200).optional(),
    content: z.string().max(50000).optional(),
    type: z.nativeEnum(KnowledgeType).optional(),
    tags: z.array(z.string().trim().min(1)).optional(),
    projectId: z.string().min(1).nullable().optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "Envie ao menos um campo: title, content, type, tags ou projectId.",
  });

export async function GET(req: NextRequest, route: RouteContext<"/api/v1/knowledge/[id]">) {
  const ctx = await authenticateApiRequest(req, { central: true });
  if (!ctx) return unauthorized();
  const { db } = ctx;

  const { id } = await route.params;
  const item = await db.knowledgeItem.findUnique({ where: { id } });
  if (!item) return notFound();
  return NextResponse.json({ knowledge: item });
}

// PATCH /api/v1/knowledge/:id — edits an existing document in place. Only the
// fields sent are changed; `content` replaces the whole text.
export async function PATCH(req: NextRequest, route: RouteContext<"/api/v1/knowledge/[id]">) {
  const ctx = await authenticateApiRequest(req, { central: true });
  if (!ctx) return unauthorized();
  const { db } = ctx;

  const { id } = await route.params;
  const body = await req.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.message);

  const existing = await db.knowledgeItem.findUnique({ where: { id } });
  if (!existing) return notFound();

  const { tags, ...fields } = parsed.data;
  if (fields.projectId) {
    const project = await db.project.findUnique({ where: { id: fields.projectId } });
    if (!project) return badRequest("Projeto não encontrado.");
  }

  const item = await db.knowledgeItem.update({
    where: { id },
    data: { ...fields, tags: tags ? JSON.stringify(tags) : undefined },
  });

  await logActivity(ctx, {
    type: "knowledge.updated",
    title: `Documento atualizado via Hermes: ${item.title}`,
    entityType: "knowledge",
    entityId: item.id,
    projectId: item.projectId,
  });

  return NextResponse.json({ knowledge: item });
}
