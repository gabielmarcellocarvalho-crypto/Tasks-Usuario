import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { apiUnauthorized, authenticateApiRequest } from "@/lib/api-auth";
import { badRequest, notFound } from "@/lib/api-response";
import { saveCodeVersion } from "@/lib/components";
import { componentFields } from "@/app/api/v1/components/schema";

const current = { versions: { where: { isCurrent: true } } };

export async function GET(req: NextRequest, route: RouteContext<"/api/v1/components/[id]">) {
  const ctx = await authenticateApiRequest(req, { central: "always" });
  if (!ctx) return apiUnauthorized(req);

  const { id } = await route.params;
  const component = await ctx.db.component.findUnique({ where: { id }, include: current });
  if (!component) return notFound();
  return NextResponse.json({ component });
}

const updateSchema = z
  .strictObject(componentFields)
  .partial()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "Envie ao menos um campo para alterar.",
  })
  .refine((data) => data.language === undefined || data.code !== undefined, {
    message: "Envie language junto com code.",
  });

// PATCH /api/v1/components/:id — changes only the fields sent. New `code`
// becomes a new version; the previous one is kept.
export async function PATCH(req: NextRequest, route: RouteContext<"/api/v1/components/[id]">) {
  const ctx = await authenticateApiRequest(req, { central: "always" });
  if (!ctx) return apiUnauthorized(req);
  const { db } = ctx;

  const { id } = await route.params;
  const body = await req.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.message);
  if (!(await db.component.findUnique({ where: { id }, select: { id: true } }))) return notFound();

  const { tags, code, language, ...fields } = parsed.data;
  if (code) await saveCodeVersion(db, id, code, language);
  const component = await db.component.update({
    where: { id },
    data: { ...fields, tags: tags ? JSON.stringify(tags) : undefined },
    include: current,
  });

  await logActivity(ctx, {
    type: "component.updated",
    title: `Componente atualizado via Hermes: ${component.name}`,
    entityType: "component",
    entityId: component.id,
  });

  return NextResponse.json({ component });
}
