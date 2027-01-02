import { NextRequest, NextResponse } from "next/server";
import { apiUnauthorized, authenticateApiRequest } from "@/lib/api-auth";
import { getCriticalAlerts } from "@/lib/alerts";

// GET /api/v1/alerts — the same "what needs attention" feed the dashboard
// shows, so Hermes answering "what needs my attention today?" always
// matches what's on screen.
export async function GET(req: NextRequest) {
  const ctx = await authenticateApiRequest(req);
  if (!ctx) return apiUnauthorized(req);
  const { db } = ctx;

  const alerts = await getCriticalAlerts(db);
  return NextResponse.json({ alerts });
}
