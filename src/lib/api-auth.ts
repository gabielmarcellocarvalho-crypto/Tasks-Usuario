import { createHash, randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import { CENTRAL, forSpace, prisma } from "@/lib/db";

export function generateToken(): string {
  return randomBytes(32).toString("hex");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Authenticates a request from Hermes (or any external client) using a
 * bearer token. Updates the client's lastSeenAt as a heartbeat side effect
 * so the Hermes status widget reflects real connectivity.
 *
 * A token reaches its owner's space and the shared Central, never another
 * person's space. Knowledge and components live only in the Central
 * ("always"); activity exists in both ("optional", via `?space=central`).
 */
export async function authenticateApiRequest(req: NextRequest, { central }: { central?: "always" | "optional" } = {}) {
  const header = req.headers.get("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return null;

  const client = await prisma.apiClient.findFirst({
    where: { tokenHash: hashToken(token), active: true },
  });
  if (!client) return null;

  await prisma.apiClient.update({ where: { id: client.id }, data: { lastSeenAt: new Date() } });

  const space =
    central === "always" ||
    (central === "optional" && req.nextUrl.searchParams.get("space") === CENTRAL)
      ? CENTRAL
      : client.space;
  return { client, space, actor: client.name, db: forSpace(space) };
}
