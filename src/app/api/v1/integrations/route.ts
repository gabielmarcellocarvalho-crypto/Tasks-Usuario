import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { apiUnauthorized, authenticateApiRequest } from "@/lib/api-auth";
import { badRequest } from "@/lib/api-response";
import { IntegrationStatus } from "@/generated/prisma/client";

export async function GET(req: NextRequest) {
  const ctx = await authenticateApiRequest(req);
  if (!ctx) return apiUnauthorized(req);
  const { db } = ctx;

  const integrations = await db.integration.findMany({ orderBy: { updatedAt: "desc" } });
  return NextResponse.json({ integrations });
}

const createSchema = z.object({
  name: z.string().trim().min(1).max(200),
  category: z.string().trim().max(100).optional(),
  status: z.nativeEnum(IntegrationStatus).optional(),
  url: z.string().optional(),
  docsUrl: z.string().optional(),
  notes: z.string().optional(),
  projectId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const ctx = await authenticateApiRequest(req);
  if (!ctx) return apiUnauthorized(req);
  const { db } = ctx;

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.message);

  const integration = await db.integration.create({ data: parsed.data });

  await logActivity(ctx, {
    type: "integration.created",
    title: `Integração adicionada via Hermes: ${integration.name}`,
    entityType: "integration",
    entityId: integration.id,
    projectId: integration.projectId,
  });

  return NextResponse.json({ integration }, { status: 201 });
}
