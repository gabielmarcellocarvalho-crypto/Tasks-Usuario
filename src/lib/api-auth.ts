import { createHash, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { CENTRAL, forSpace, prisma } from "@/lib/db";

export function generateToken(): string {
  return randomBytes(32).toString("hex");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Accepts what agents tend to get wrong: "bearer" in lowercase, extra spaces or quotes. */
function readToken(req: NextRequest): string | null {
  const match = /^bearer\s+(.+)$/i.exec(req.headers.get("authorization")?.trim() ?? "");
  return match?.[1].trim().replace(/^["'<]+|["'>]+$/g, "") || null;
}

const TOKEN_LENGTH = 64;

/**
 * 401 that says what to fix. Nothing here helps guessing: a token is only
 * called revoked to someone who already holds all of it.
 */
export async function apiUnauthorized(req: NextRequest) {
  const token = readToken(req);
  let reason = "missing_token";
  let message = "A chave não chegou. Envie o cabeçalho Authorization: Bearer SUA_CHAVE.";
  if (token && !/^[0-9a-f]{64}$/.test(token)) {
    reason = "malformed_token";
    message =
      token.length === TOKEN_LENGTH
        ? "A chave chegou com caracteres inválidos. Ela só tem números e letras de a até f."
        : `A chave chegou com ${token.length} caracteres, mas tem ${TOKEN_LENGTH}. Ela foi cortada ou trocada no caminho.`;
  } else if (token) {
    const known = await prisma.apiClient.count({ where: { tokenHash: hashToken(token) } });
    reason = known ? "revoked_token" : "unknown_token";
    message = known
      ? "Esta chave foi revogada na aba Hermes. Gere outra."
      : "A chave chegou inteira, mas não existe neste painel. Confira se é a chave certa.";
  }
  return NextResponse.json({ error: "unauthorized", reason, message }, { status: 401 });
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
  const token = readToken(req);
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
