import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CENTRAL, forSpace, prisma } from "@/lib/db";
import { MIN_PASSWORD_LENGTH, verifyPassword } from "@/lib/password";
import { SPACE_COOKIE_NAME as SPACE_COOKIE } from "@/components/shell/space-cookie";
import { readSessionToken, SESSION_COOKIE } from "@/lib/session";

export type SessionUser = { id: string; name: string; sessionVersion: number };

/** The account that manages the other people's first password. */
export const OWNER_ID = "gabriel";

/**
 * First access only: until the owner picks a password in Configurações, the
 * one in GABRIEL_PASSWORD (set on the server, never in this repo) works.
 */
export function bootstrapPassword(): string | null {
  const password = process.env.GABRIEL_PASSWORD;
  return password && password.length >= MIN_PASSWORD_LENGTH ? password : null;
}

export async function checkCredentials(
  userId: string,
  password: string,
): Promise<SessionUser | null> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !password) return null;
  const valid = user.passwordHash
    ? await verifyPassword(password, user.passwordHash)
    : user.id === OWNER_ID && password === bootstrapPassword();
  return valid ? user : null;
}

export const getUser = cache(async (): Promise<SessionUser | null> => {
  const claims = readSessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!claims) return null;
  const user = await prisma.user.findUnique({
    where: { id: claims.userId },
    select: { id: true, name: true, sessionVersion: true },
  });
  return user && user.sessionVersion === claims.version ? user : null;
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

/**
 * Who is asking, which space is open, and a database client locked to it.
 * Must be the first line of every page and Server Action (actions are
 * reachable by a direct POST, so the proxy alone does not protect them).
 * `privateOnly` is for the areas that do not exist in the Central.
 */
export async function getContext({ privateOnly = false } = {}) {
  const user = await requireUser();
  const central = (await cookies()).get(SPACE_COOKIE)?.value === CENTRAL;
  if (central && privateOnly) redirect("/");
  const space = central ? CENTRAL : user.id;
  return { user, central, space, actor: user.name, db: forSpace(space) };
}
