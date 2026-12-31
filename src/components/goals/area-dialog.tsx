"use client";

import { useState, useTransition } from "react";
import { Pencil } from "lucide-react";
import { saveArea } from "@/app/(app)/metas/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { frequencyLabel, type GoalItem } from "@/lib/mandala";
import type { GoalFrequency } from "@/generated/prisma/client";

const FREQUENCIES: { value: GoalFrequency; label: string }[] = [
  { value: "DAILY", label: "Todo dia" },
  { value: "WEEKLY", label: "Por semana" },
  { value: "MONTHLY", label: "Por mês" },
  { value: "ONCE", label: "Meta única" },
];

export function AreaDialog({
  mandalaId,
  area,
  name,
  actions,
  progress,
  onClose,
}: {
  mandalaId: string;
  area: number;
  name: string;
  actions: GoalItem[];
  progress: (number | null)[];
  onClose: () => void;
}) {
  const empty = !name && actions.every((a) => !a.title);
  const [editing, setEditing] = useState(empty);
  const [draftName, setDraftName] = useState(name);
  const [draft, setDraft] = useState(
    actions.map(({ title, frequency, target }) => ({ title, frequency, target })),
  );
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();

  function change(index: number, values: Partial<(typeof draft)[number]>) {
    setDraft((rows) => rows.map((row, i) => (i === index ? { ...row, ...values } : row)));
  }

  function save() {
    setError(false);
    startTransition(async () => {
      try {
        await saveArea({ mandalaId, area, name: draftName, actions: draft });
        onClose();
      } catch {
        setError(true);
      }
    });
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{name || `Área ${area + 1}`}</DialogTitle>
          <DialogDescription>
            {editing
              ? "Dê um nome à área e escreva até 8 ações que levam até ela."
              : "O que você cumpriu no mês selecionado."}
          </DialogDescription>
        </DialogHeader>

        {editing ? (
          <form action={save} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="area-name">Nome da área</Label>
              <Input
                id="area-name"
                value={draftName}
                maxLength={24}
                placeholder="Ex.: Sono"
                onChange={(e) => setDraftName(e.target.value)}
              />
            </div>
            <ol className="flex flex-col gap-3">
              {draft.map((row, i) => (
                <li key={i} className="flex flex-col gap-1.5 sm:flex-row">
                  <Input
                    aria-label={`Ação ${i + 1}`}
                    value={row.title}
                    maxLength={80}
                    placeholder={`Ação ${i + 1}`}
                    onChange={(e) => change(i, { title: e.target.value })}
                  />
                  <div className="flex shrink-0 gap-1.5">
                    <select
                      aria-label={`Frequência da ação ${i + 1}`}
                      value={row.frequency}
                      onChange={(e) =>
                        change(i, { frequency: e.target.value as GoalFrequency, target: 1 })
                      }
                      className="h-8 flex-1 rounded-lg border border-input bg-popover px-2 text-base md:text-sm"
                    >
                      {FREQUENCIES.map((f) => (
                        <option key={f.value} value={f.value}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                    {row.frequency === "WEEKLY" || row.frequency === "MONTHLY" ? (
                      <select
                        aria-label={`Quantas vezes, ação ${i + 1}`}
                        value={row.target}
                        onChange={(e) => change(i, { target: Number(e.target.value) })}
                        className="h-8 rounded-lg border border-input bg-popover px-2 text-base md:text-sm"
                      >
                        {Array.from({ length: row.frequency === "WEEKLY" ? 7 : 31 }, (_, n) => (
                          <option key={n} value={n + 1}>
                            {n + 1}x
                          </option>
                        ))}
                      </select>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                Não foi possível salvar. Tente de novo.
              </p>
            ) : null}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancelar
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? "Salvando…" : "Salvar área"}
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <>
            <ul className="flex flex-col gap-3">
              {actions.map((action, i) =>
                action.title ? (
                  <li key={action.id} className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span>{action.title}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {frequencyLabel(action)}
                        {progress[i] === null ? "" : ` · ${Math.round(progress[i]! * 100)}%`}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-mandala"
                        style={{ width: `${(progress[i] ?? 0) * 100}%` }}
                      />
                    </div>
                  </li>
                ) : null,
              )}
            </ul>
            <DialogFooter>
              <Button variant="outline" className="gap-1.5" onClick={() => setEditing(true)}>
                <Pencil className="size-3.5" />
                Editar área
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
