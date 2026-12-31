import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "base_session";

export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export type SessionClaims = { userId: string; version: number };

const sha256 = (value: string) => createHash("sha256").update(value).digest();

// Derived from the database URL: already secret, high-entropy and present in
// every environment, so there is no extra variable to configure or forget.
function sign(payload: string): string {
  const secret = process.env.DATABASE_URL;
  if (!secret) throw new Error("DATABASE_URL não configurada.");
  return createHmac("sha256", sha256(`base-session:${secret}`)).update(payload).digest("hex");
}

export function createSessionToken({ userId, version }: SessionClaims): string {
  const payload = `${userId}.${version}.${Math.floor(Date.now() / 1000) + SESSION_MAX_AGE}`;
  return `${payload}.${sign(payload)}`;
}

/**
 * Checks signature and expiry only. getUser() in auth.ts also compares the
 * version with the database, which is what signs devices out after a password
 * change.
 */
export function readSessionToken(token: string | undefined): SessionClaims | null {
  const [userId, version, expires, signature, ...rest] = token?.split(".") ?? [];
  if (!userId || !version || !expires || !signature || rest.length > 0) return null;
  if (!timingSafeEqual(sha256(signature), sha256(sign(`${userId}.${version}.${expires}`)))) {
    return null;
  }
  if (!(Number(expires) > Date.now() / 1000)) return null;
  return { userId, version: Number(version) };
}
