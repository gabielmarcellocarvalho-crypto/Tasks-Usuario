import { createHash, createHmac, scryptSync, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "base_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days
export const MIN_PASSWORD_LENGTH = 12;

export type SessionUser = { id: string; name: string };

// Passwords live in environment variables, never in this (public) repository.
const USERS: (SessionUser & { passwordEnv: string })[] = [
  { id: "gabriel", name: "Gabriel", passwordEnv: "GABRIEL_PASSWORD" },
];

function configuredPassword(id: string): string | null {
  const user = USERS.find((u) => u.id === id);
  const password = user ? process.env[user.passwordEnv] : undefined;
  return password && password.length >= MIN_PASSWORD_LENGTH ? password : null;
}

/** False until the password is set on the server. Nobody can sign in while it is. */
export function isLoginConfigured(): boolean {
  return USERS.some((u) => configuredPassword(u.id) !== null);
}

// The signing key comes from the user's own password, so changing the
// password signs out every device. scrypt is slow on purpose: cache it.
const keyCache = new Map<string, Buffer>();
function signingKey(id: string): Buffer | null {
  const password = configuredPassword(id);
  if (!password) return null;
  const cacheKey = `${id}:${password}`;
  let key = keyCache.get(cacheKey);
  if (!key) {
    key = scryptSync(password, `base-session:${id}`, 32);
    keyCache.set(cacheKey, key);
  }
  return key;
}

const sha256 = (value: string) => createHash("sha256").update(value).digest();

export function checkPassword(id: string, password: string): boolean {
  const expected = configuredPassword(id);
  return expected !== null && timingSafeEqual(sha256(password), sha256(expected));
}

export function createSessionToken(id: string): string {
  const key = signingKey(id);
  if (!key) throw new Error("Login não configurado.");
  const payload = `${id}.${Math.floor(Date.now() / 1000) + SESSION_MAX_AGE}`;
  return `${payload}.${createHmac("sha256", key).update(payload).digest("hex")}`;
}

export function readSessionToken(token: string | undefined): SessionUser | null {
  const [id, expires, signature, ...rest] = token?.split(".") ?? [];
  if (!id || !expires || !signature || rest.length > 0) return null;

  const user = USERS.find((u) => u.id === id);
  const key = signingKey(id);
  if (!user || !key) return null;

  const expected = createHmac("sha256", key).update(`${id}.${expires}`).digest("hex");
  if (!timingSafeEqual(sha256(signature), sha256(expected))) return null;
  if (!(Number(expires) > Date.now() / 1000)) return null;
  return { id: user.id, name: user.name };
}
