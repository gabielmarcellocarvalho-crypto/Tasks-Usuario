"use client";

import { useState, useTransition } from "react";
import { createMandala } from "@/app/(app)/metas/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function CreateMandala({ year }: { year: number }) {
  const [goal, setGoal] = useState("");
  const [pending, startTransition] = useTransition();
  const create = (template: boolean) =>
    startTransition(() => createMandala({ year, goal, template }));

  return (
    <section className="flex max-w-xl flex-col gap-5 rounded-lg border border-border bg-card p-5">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-lg font-semibold">Suas metas de {year}</h2>
        <p className="text-sm text-muted-foreground">
          Uma meta no centro, 8 áreas da vida em volta e 8 ações em cada área. Você marca o que fez
          e a mandala vai acendendo até dezembro.
        </p>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="goal">Qual é a sua meta principal do ano?</Label>
        <Input
          id="goal"
          value={goal}
          maxLength={120}
          placeholder="Escreva de um jeito que dê para medir"
          onChange={(e) => setGoal(e.target.value)}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button disabled={pending || !goal.trim()} onClick={() => create(true)}>
          {pending ? "Criando…" : "Começar com um modelo"}
        </Button>
        <Button
          variant="outline"
          disabled={pending || !goal.trim()}
          onClick={() => create(false)}
        >
          Começar em branco
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        O modelo vem com Sono, Foco, Dinheiro, Família, Pessoas, Saúde, Aprender e Mente. Tudo pode
        ser editado depois.
      </p>
    </section>
  );
}
