"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { checkCredentials, getContext, OWNER_ID, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hashPassword, MIN_PASSWORD_LENGTH } from "@/lib/password";
import { createSessionToken, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/session";
import { resetDatabase, seedDemoData } from "@/lib/seed";

export async function resetDemoData() {
  const { db } = await getContext({ privateOnly: true });
  await resetDatabase(db);
  await seedDemoData(db);
  revalidatePath("/", "layout");
}

export async function wipeAllData() {
  const { db } = await getContext({ privateOnly: true });
  await resetDatabase(db);
  revalidatePath("/", "layout");
}

export type PasswordState = { ok: boolean; message: string } | null;

function readNewPassword(formData: FormData): { password: string } | { error: string } {
  const password = String(formData.get("password") ?? "");
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: `Use pelo menos ${MIN_PASSWORD_LENGTH} caracteres.` };
  }
  if (password !== formData.get("confirm")) return { error: "As senhas não são iguais." };
  return { password };
}

export async function changeMyPassword(
  _prev: PasswordState,
  formData: FormData,
): Promise<PasswordState> {
  const user = await requireUser();
  const next = readNewPassword(formData);
  if ("error" in next) return { ok: false, message: next.error };
  if (!(await checkCredentials(user.id, String(formData.get("current") ?? "")))) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return { ok: false, message: "A senha atual está incorreta." };
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(next.password), sessionVersion: { increment: 1 } },
  });
  // Every session was just revoked; renew this one so the person stays in.
  (await cookies()).set(
    SESSION_COOKIE,
    createSessionToken({ userId: updated.id, version: updated.sessionVersion }),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE,
    },
  );
  return { ok: true, message: "Senha trocada." };
}

/** Only the owner can set someone else's password. */
export async function setUserPassword(
  _prev: PasswordState,
  formData: FormData,
): Promise<PasswordState> {
  const user = await requireUser();
  const userId = String(formData.get("userId") ?? "");
  if (user.id !== OWNER_ID || userId === OWNER_ID) {
    return { ok: false, message: "Sem permissão." };
  }
  const next = readNewPassword(formData);
  if ("error" in next) return { ok: false, message: next.error };

  const { count } = await prisma.user.updateMany({
    where: { id: userId },
    data: { passwordHash: await hashPassword(next.password), sessionVersion: { increment: 1 } },
  });
  if (count === 0) return { ok: false, message: "Usuário não encontrado." };
  revalidatePath("/configuracoes");
  return { ok: true, message: "Senha definida." };
}
