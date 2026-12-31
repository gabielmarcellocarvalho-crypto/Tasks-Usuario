"use client";

import { useState, useTransition } from "react";
import { saveGoal } from "@/app/(app)/metas/actions";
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

export function GoalDialog({
  mandalaId,
  goal,
  onClose,
}: {
  mandalaId: string;
  goal: string;
  onClose: () => void;
}) {
  const [value, setValue] = useState(goal);
  const [pending, startTransition] = useTransition();

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Meta do ano</DialogTitle>
          <DialogDescription>Uma só, específica, com prazo até dezembro.</DialogDescription>
        </DialogHeader>
        <form
          action={() =>
            startTransition(async () => {
              await saveGoal(mandalaId, value);
              onClose();
            })
          }
          className="flex flex-col gap-4"
        >
          <Input
            aria-label="Meta do ano"
            value={value}
            maxLength={120}
            required
            onChange={(e) => setValue(e.target.value)}
          />
          <DialogFooter>
            <Button type="submit" disabled={pending || !value.trim()}>
              {pending ? "Salvando…" : "Salvar meta"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
