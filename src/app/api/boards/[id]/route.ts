import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { badRequest, unauthorized } from "@/lib/api-response";
import { getUser } from "@/lib/auth";
import { boardDataSchema, MAX_BOARD_CHARS } from "@/lib/board";
import { forSpace } from "@/lib/db";

const saveSchema = z.object({ version: z.number().int(), data: boardDataSchema });

// Autosave for the board editor. A route instead of a Server Action so that
// saving every few seconds neither re-renders the page nor waits in line with
// navigation. Boards are private, so this is always the person's own space.
export async function PUT(req: NextRequest, route: RouteContext<"/api/boards/[id]">) {
  const user = await getUser();
  if (!user) return unauthorized();

  const raw = await req.text();
  if (raw.length > MAX_BOARD_CHARS) return badRequest("Quadro grande demais.");
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return badRequest("JSON inválido.");
  }
  const parsed = saveSchema.safeParse(body);
  if (!parsed.success) return badRequest(parsed.error.message);

  const { id } = await route.params;
  const { version, data } = parsed.data;
  const { count } = await forSpace(user.id).board.updateMany({
    where: { id, version },
    data: { data: JSON.stringify(data), version: version + 1 },
  });
  if (count === 0) return NextResponse.json({ error: "conflict" }, { status: 409 });
  return NextResponse.json({ version: version + 1 });
}
