import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { apiUnauthorized, authenticateApiRequest } from "@/lib/api-auth";
import { badRequest } from "@/lib/api-response";
import { componentFields } from "@/app/api/v1/components/schema";

// Previews are inline images, so the list leaves them out; GET /:id has them.
export async function GET(req: NextRequest) {
  const ctx = await authenticateApiRequest(req, { central: "always" });
  if (!ctx) return apiUnauthorized(req);
  const { db } = ctx;

  const components = await db.component.findMany({
    orderBy: { updatedAt: "desc" },
    omit: { previewUrl: true },
    include: { versions: { where: { isCurrent: true } } },
  });
  return NextResponse.json({ components });
}

const createSchema = z.strictObject(componentFields);

export async function POST(req: NextRequest) {
  const ctx = await authenticateApiRequest(req, { central: "always" });
  if (!ctx) return apiUnauthorized(req);
  const { db } = ctx;

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.message);

  const { tags, code, language, ...fields } = parsed.data;
  const component = await db.component.create({
    data: {
      ...fields,
      tags: JSON.stringify(tags ?? []),
      versions: code
        ? { create: { version: "1.0", code, language, isCurrent: true } }
        : undefined,
    },
    include: { versions: true },
  });

  await logActivity(ctx, {
    type: "component.created",
    title: `Componente adicionado via Hermes: ${component.name}`,
    entityType: "component",
    entityId: component.id,
  });

  return NextResponse.json({ component }, { status: 201 });
}
