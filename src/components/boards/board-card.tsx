"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Copy, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { deleteBoard, duplicateBoard, renameBoard } from "@/app/(app)/brainstorming/actions";
import { BoardPreview } from "@/components/boards/board-preview";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { KIND_LABEL, type BoardData } from "@/lib/board";
import { formatDateFull } from "@/lib/format";
import type { BoardKind } from "@/generated/prisma/client";

export function BoardCard({
  id,
  title,
  kind,
  updatedAt,
  data,
}: {
  id: string;
  title: string;
  kind: BoardKind;
  updatedAt: string;
  data: BoardData;
}) {
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);
  const [name, setName] = useState(title);
  const [pending, startTransition] = useTransition();
  const close = () => setDialog(null);

  return (
    <div className="relative">
      <Link
        href={`/brainstorming/${id}`}
        className="flex flex-col overflow-hidden rounded-lg border border-border bg-card outline-none transition-colors hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="border-b border-border bg-background/50">
          <BoardPreview {...data} />
        </span>
        <span className="flex flex-col gap-1 p-3 pr-12">
          <span className="truncate text-sm font-medium">{title}</span>
          <span className="text-xs text-muted-foreground">
            {KIND_LABEL[kind]}, editado em {formatDateFull(updatedAt)}
          </span>
        </span>
      </Link>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              className="absolute bottom-3 right-2"
              disabled={pending}
              aria-label={`Opções de ${title}`}
            />
          }
        >
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            onClick={() => {
              setName(title);
              setDialog("rename");
            }}
          >
            <Pencil className="size-4" />
            Renomear
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => startTransition(() => duplicateBoard(id))}>
            <Copy className="size-4" />
            Duplicar
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setDialog("delete")}>
            <Trash2 className="size-4" />
            Excluir
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={dialog !== null} onOpenChange={(open) => !open && close()}>
        <DialogContent className="sm:max-w-sm">
          {dialog === "delete" ? (
            <>
              <DialogHeader>
                <DialogTitle>Excluir “{title}”?</DialogTitle>
                <DialogDescription>O quadro inteiro será apagado, sem volta.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={close}>
                  Cancelar
                </Button>
                <Button
                  variant="destructive"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      await deleteBoard(id);
                      close();
                    })
                  }
                >
                  {pending ? "Excluindo…" : "Excluir projeto"}
                </Button>
              </DialogFooter>
            </>
          ) : (
            <form
              action={() =>
                startTransition(async () => {
                  await renameBoard(id, name);
                  close();
                })
              }
              className="flex flex-col gap-4"
            >
              <DialogHeader>
                <DialogTitle>Renomear projeto</DialogTitle>
              </DialogHeader>
              <Input
                aria-label="Nome do projeto"
                value={name}
                maxLength={120}
                required
                onChange={(e) => setName(e.target.value)}
              />
              <DialogFooter>
                <Button type="submit" disabled={pending || !name.trim()}>
                  {pending ? "Salvando…" : "Salvar nome"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
