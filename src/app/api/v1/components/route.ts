import { NextRequest, NextResponse } from "next/server";
import { authenticateApiRequest } from "@/lib/api-auth";
import { unauthorized } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  const ctx = await authenticateApiRequest(req, { central: true });
  if (!ctx) return unauthorized();
  const { db } = ctx;

  const components = await db.component.findMany({
    orderBy: { updatedAt: "desc" },
    include: { versions: { where: { isCurrent: true } } },
  });
  return NextResponse.json({ components });
}
