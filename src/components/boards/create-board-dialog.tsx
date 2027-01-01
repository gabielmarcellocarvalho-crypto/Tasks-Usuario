"use client";

import { useState, useTransition } from "react";
import { Network, PenLine, Plus, Workflow } from "lucide-react";
import { createBoard } from "@/app/(app)/brainstorming/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { KIND_LABEL } from "@/lib/board";

const KINDS = [
  { kind: "MINDMAP", icon: Network, hint: "Uma ideia no centro e os ramos em volta" },
  { kind: "WORKFLOW", icon: Workflow, hint: "Etapas e decisões, uma depois da outra" },
  { kind: "BLANK", icon: PenLine, hint: "Notas, textos e formas soltas" },
] as const;

export function CreateBoardDialog() {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <>
      <Button size="sm" className="gap-1.5" onClick={() => setOpen(true)}>
        <Plus className="size-4" />
        Novo projeto
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Novo projeto</DialogTitle>
          </DialogHeader>
          <form
            action={(formData) => startTransition(() => createBoard(formData))}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="board-title">Nome</Label>
              <Input id="board-title" name="title" maxLength={120} required autoFocus />
            </div>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-medium">Começar com</legend>
              {KINDS.map(({ kind, icon: Icon, hint }, i) => (
                <label
                  key={kind}
                  className="flex cursor-pointer items-center gap-3 rounded-lg border border-border p-3 has-checked:border-primary has-checked:bg-primary/10 has-focus-visible:ring-2 has-focus-visible:ring-ring"
                >
                  <input
                    type="radio"
                    name="kind"
                    value={kind}
                    defaultChecked={i === 0}
                    className="sr-only"
                  />
                  <Icon className="size-5 shrink-0" />
                  <span className="flex flex-col">
                    <span className="text-sm font-medium">{KIND_LABEL[kind]}</span>
                    <span className="text-xs text-muted-foreground">{hint}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <DialogFooter>
              <Button type="submit" disabled={pending}>
                {pending ? "Criando…" : "Criar projeto"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
