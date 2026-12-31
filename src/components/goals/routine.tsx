"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Check, ChevronDown } from "lucide-react";
import { setCheck } from "@/app/(app)/metas/actions";
import { addDays, countIn, monthRange, weekRange, type GoalItem } from "@/lib/mandala";
import { cn } from "@/lib/utils";

type Change = { id: string; day: string; done: boolean };

export function Routine({
  year,
  now,
  items,
  dailyOnly = false,
}: {
  year: number;
  now: string;
  items: GoalItem[];
  dailyOnly?: boolean;
}) {
  const [back, setBack] = useState(false);
  const [error, setError] = useState(false);
  const [, startTransition] = useTransition();
  const [current, apply] = useOptimistic(items, (state, change: Change) =>
    state.map((item) => {
      if (item.id !== change.id) return item;
      const rest = item.frequency === "ONCE" ? [] : item.days.filter((d) => d !== change.day);
      return { ...item, days: change.done ? [...rest, change.day] : rest };
    }),
  );

  if (now < `${year}-01-01`) {
    return (
      <p className="rounded-lg border border-border bg-card px-4 py-6 text-sm text-muted-foreground">
        A rotina começa em 1º de janeiro de {year}. Até lá, ajuste as áreas e as ações.
      </p>
    );
  }
  if (now > `${year}-12-31`) {
    return (
      <p className="rounded-lg border border-border bg-card px-4 py-6 text-sm text-muted-foreground">
        O ano de {year} terminou. Veja cada mês para lembrar como foi.
      </p>
    );
  }

  const yesterday = addDays(now, -1);
  const canGoBack = yesterday >= `${year}-01-01`;
  const day = back && canGoBack ? yesterday : now;
  const active = current.filter((i) => i.startedOn && i.startedOn <= day);
  const week = weekRange(day);
  const month = monthRange(year, Number(day.slice(5, 7)));

  const groups = [
    { title: "Todo dia", items: active.filter((i) => i.frequency === "DAILY") },
    { title: "Esta semana", items: active.filter((i) => i.frequency === "WEEKLY"), range: week },
    { title: "Este mês", items: active.filter((i) => i.frequency === "MONTHLY"), range: month },
    { title: "Metas únicas do ano", items: active.filter((i) => i.frequency === "ONCE") },
  ].slice(0, dailyOnly ? 1 : undefined);

  function isDone(item: GoalItem, range?: { start: string; end: string }) {
    if (range) return countIn(item, range) >= item.target;
    return item.frequency === "ONCE" ? item.days.length > 0 : item.days.includes(day);
  }

  function toggle(item: GoalItem, done: boolean) {
    setError(false);
    startTransition(async () => {
      apply({ id: item.id, day, done });
      try {
        await setCheck(item.id, day, done);
      } catch {
        setError(true);
      }
    });
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Rotina</h2>
        <div className="flex gap-1 text-xs">
          {[false, ...(canGoBack ? [true] : [])].map((option) => (
            <button
              key={String(option)}
              aria-pressed={back === option}
              onClick={() => setBack(option)}
              className={cn(
                "rounded-md px-2.5 py-1 text-muted-foreground",
                back === option && "bg-muted text-foreground",
              )}
            >
              {option ? "Ontem" : "Hoje"}
            </button>
          ))}
        </div>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          Não foi possível marcar. Tente de novo.
        </p>
      ) : null}
      {active.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhuma ação para este dia. Toque em uma área da mandala para adicionar.
        </p>
      ) : null}

      {groups.map((group) =>
        group.items.length === 0 ? null : (
          <details key={group.title} open={group.title === "Todo dia"} className="group">
            <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between rounded-md text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
              {group.title}
              <span className="flex items-center gap-1.5 text-xs tabular-nums text-muted-foreground">
                {group.items.filter((i) => isDone(i, group.range)).length} de {group.items.length}
                <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
              </span>
            </summary>
            <ul>
              {group.items.map((item) => {
                const once = item.frequency === "ONCE";
                const done = once ? item.days.length > 0 : item.days.includes(day);
                const count = group.range ? countIn(item, group.range) : 0;
                return (
                  <li key={item.id}>
                    <button
                      role="checkbox"
                      aria-checked={done}
                      onClick={() => toggle(item, !done)}
                      className="flex min-h-10 w-full items-center gap-3 rounded-md px-1 text-left text-sm outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span
                        className={cn(
                          "flex size-5 shrink-0 items-center justify-center rounded-[5px] border border-input",
                          done && "border-mandala bg-mandala text-black",
                        )}
                      >
                        {done ? <Check className="size-3.5" strokeWidth={3} /> : null}
                      </span>
                      <span className={cn("flex-1", done && "text-muted-foreground")}>
                        {item.title}
                      </span>
                      {group.range ? (
                        <span
                          className={cn(
                            "text-xs tabular-nums text-muted-foreground",
                            count >= item.target && "text-mandala",
                          )}
                        >
                          {count}/{item.target}
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </details>
        ),
      )}
    </div>
  );
}
