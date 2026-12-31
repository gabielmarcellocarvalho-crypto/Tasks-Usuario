"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SPACE_COOKIE_NAME } from "@/components/shell/space-cookie";
import { checkCredentials, requireUser } from "@/lib/auth";
import { createSessionToken, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/session";

export type LoginState = { error: string } | null;

const cookieOptions = {
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge: SESSION_MAX_AGE,
} as const;

async function endSession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(SPACE_COOKIE_NAME);
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const user = await checkCredentials(username, String(formData.get("password") ?? ""));

  if (!user) {
    // Slows down password guessing.
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return { error: "Usuário ou senha incorretos." };
  }

  const jar = await cookies();
  jar.delete(SPACE_COOKIE_NAME);
  jar.set(
    SESSION_COOKIE,
    createSessionToken({ userId: user.id, version: user.sessionVersion }),
    { ...cookieOptions, httpOnly: true },
  );
  redirect("/");
}

export async function logout() {
  await endSession();
  redirect("/login");
}

/** Leaves this account and asks for the other person's password. */
export async function switchUser(userId: string) {
  await endSession();
  redirect(`/login?usuario=${encodeURIComponent(userId)}`);
}

export async function openSpace(space: "private" | "central") {
  await requireUser();
  const jar = await cookies();
  // Readable by the browser on purpose: see SpaceSync. It grants nothing.
  if (space === "central") jar.set(SPACE_COOKIE_NAME, "central", cookieOptions);
  else jar.delete(SPACE_COOKIE_NAME);
  redirect("/");
}
