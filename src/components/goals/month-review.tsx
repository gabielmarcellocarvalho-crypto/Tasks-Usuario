"use client";

import { useState, useTransition } from "react";
import { saveReview } from "@/app/(app)/metas/actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MONTHS } from "@/lib/mandala";

export function MonthReview({
  mandalaId,
  month,
  worked: initialWorked,
  adjust: initialAdjust,
}: {
  mandalaId: string;
  month: number;
  worked: string;
  adjust: string;
}) {
  const [worked, setWorked] = useState(initialWorked);
  const [adjust, setAdjust] = useState(initialAdjust);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <form
      action={() =>
        startTransition(async () => {
          await saveReview({ mandalaId, month, worked, adjust });
          setSaved(true);
        })
      }
      onChange={() => setSaved(false)}
      className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4"
    >
      <h2 className="text-sm font-semibold">Revisão de {MONTHS[month - 1].toLowerCase()}</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="worked">O que funcionou</Label>
          <Textarea id="worked" rows={3} maxLength={4000} value={worked} onChange={(e) => setWorked(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="adjust">O que vou mudar no próximo mês</Label>
          <Textarea id="adjust" rows={3} maxLength={4000} value={adjust} onChange={(e) => setAdjust(e.target.value)} />
        </div>
      </div>
      <Button type="submit" size="sm" variant="outline" disabled={pending} className="self-start">
        {pending ? "Salvando…" : saved ? "Revisão salva" : "Salvar revisão"}
      </Button>
    </form>
  );
}
