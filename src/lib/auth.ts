import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { readSessionToken, SESSION_COOKIE, type SessionUser } from "@/lib/session";

export async function getUser(): Promise<SessionUser | null> {
  return readSessionToken((await cookies()).get(SESSION_COOKIE)?.value);
}

/**
 * Must be the first line of every Server Action: they are reachable by a
 * direct POST, so the proxy alone does not protect them.
 */
export async function requireUser(): Promise<SessionUser> {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}
