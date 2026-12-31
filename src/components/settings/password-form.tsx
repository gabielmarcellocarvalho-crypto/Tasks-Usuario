"use client";

import { useActionState, useId } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { PasswordState } from "@/app/(app)/configuracoes/actions";

export function PasswordForm({
  action,
  userId,
  askCurrent = false,
  submitLabel,
  note,
}: {
  action: (prev: PasswordState, formData: FormData) => Promise<PasswordState>;
  userId?: string;
  askCurrent?: boolean;
  submitLabel: string;
  note: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const id = useId();

  const fields = [
    ...(askCurrent ? [["current", "Senha atual", "current-password"]] : []),
    ["password", "Nova senha (12 ou mais caracteres)", "new-password"],
    ["confirm", "Repita a nova senha", "new-password"],
  ];

  return (
    <form action={formAction} className="mt-2 flex max-w-sm flex-col gap-3">
      {userId ? <input type="hidden" name="userId" value={userId} /> : null}
      {fields.map(([name, label, autoComplete]) => (
        <div key={name} className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-${name}`}>{label}</Label>
          <Input
            id={`${id}-${name}`}
            name={name}
            type="password"
            autoComplete={autoComplete}
            required
          />
        </div>
      ))}
      <p className="text-xs text-muted-foreground">{note}</p>
      {state ? (
        <p role="status" className={state.ok ? "text-sm text-status-success" : "text-sm text-destructive"}>
          {state.message}
        </p>
      ) : null}
      <Button type="submit" size="sm" disabled={pending} className="self-start">
        {pending ? "Salvando…" : submitLabel}
      </Button>
    </form>
  );
}
