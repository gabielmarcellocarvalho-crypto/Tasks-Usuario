import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Zap } from "lucide-react";
import { bootstrapPassword, getUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { MIN_PASSWORD_LENGTH } from "@/lib/password";
import { LoginForm } from "@/app/login/login-form";

export const metadata: Metadata = { title: "Entrar — Base" };
export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ usuario?: string }>;
}) {
  if (await getUser()) redirect("/");
  const { usuario } = await searchParams;

  const configured =
    bootstrapPassword() !== null ||
    (await prisma.user.count({ where: { passwordHash: { not: null } } })) > 0;

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-4">
      <div className="flex w-full max-w-sm flex-col gap-6 rounded-lg border border-border bg-card p-6">
        <div className="flex items-center gap-2">
          <div className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Zap className="size-4" strokeWidth={2.5} />
          </div>
          <h1 className="font-brand text-base font-semibold tracking-tight">Entrar na Base</h1>
        </div>
        {configured ? (
          <LoginForm username={usuario ?? ""} />
        ) : (
          <p className="text-sm text-muted-foreground">
            O login ainda não foi configurado. Defina a variável{" "}
            <code className="rounded bg-muted px-1 py-0.5">GABRIEL_PASSWORD</code> no servidor, com
            pelo menos {MIN_PASSWORD_LENGTH} caracteres, e publique de novo.
          </p>
        )}
      </div>
    </main>
  );
}
