import { NextRequest, NextResponse } from "next/server";
import { apiUnauthorized, authenticateApiRequest } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
  const ctx = await authenticateApiRequest(req, { central: "optional" });
  if (!ctx) return apiUnauthorized(req);
  const { db } = ctx;

  const limit = Number(req.nextUrl.searchParams.get("limit") ?? "50");
  const activities = await db.activity.findMany({
    orderBy: { createdAt: "desc" },
    take: Math.min(limit, 200),
  });
  return NextResponse.json({ activities });
}
