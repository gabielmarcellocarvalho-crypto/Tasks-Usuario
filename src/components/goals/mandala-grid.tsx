"use client";

import { useState } from "react";
import { AreaDialog } from "@/components/goals/area-dialog";
import { GoalDialog } from "@/components/goals/goal-dialog";
import { average, monthProgress, type GoalItem } from "@/lib/mandala";
import { cn } from "@/lib/utils";

const NINE = Array.from({ length: 9 }, (_, i) => i);
const CENTER = 4;
/** Position around a center (0-8 without 4) to index 0-7. */
const around = (position: number) => (position < CENTER ? position : position - 1);

export function MandalaGrid({
  mandalaId,
  goal,
  year,
  month,
  now,
  items,
}: {
  mandalaId: string;
  goal: string;
  year: number;
  month: number;
  now: string;
  items: GoalItem[];
}) {
  const [area, setArea] = useState<number | null>(null);
  const [editingGoal, setEditingGoal] = useState(false);

  const areas = NINE.slice(0, 8).map((a) => {
    const own = items.filter((i) => i.area === a);
    const actions = own.filter((i) => i.slot > 0);
    const progress = actions.map((i) => monthProgress(i, year, month, now));
    return {
      name: own.find((i) => i.slot === 0)?.title ?? "",
      actions,
      progress,
      average: average(progress),
    };
  });
  const total = average(areas.map((a) => a.average));

  return (
    <>
      <div className="@container w-full max-w-3xl">
        <div className="grid grid-cols-3 gap-[1.4cqw]">
          {NINE.map((block) => {
            if (block === CENTER) {
              return (
                <div key={block} className="grid grid-cols-3 gap-[0.7cqw]">
                  {NINE.map((cell) =>
                    cell === CENTER ? (
                      <button
                        key={cell}
                        onClick={() => setEditingGoal(true)}
                        aria-label={`Meta do ano: ${goal}`}
                        className="rounded-[0.7cqw] outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Square text="META" value={total ?? 1} kind="goal" filled />
                      </button>
                    ) : (
                      <button
                        key={cell}
                        onClick={() => setArea(around(cell))}
                        aria-label={`Área ${areas[around(cell)].name || around(cell) + 1}`}
                        tabIndex={-1}
                        className="rounded-[0.7cqw] outline-none"
                      >
                        <Square
                          text={areas[around(cell)].name}
                          value={areas[around(cell)].average}
                          kind="area"
                          filled={areas[around(cell)].name !== ""}
                        />
                      </button>
                    ),
                  )}
                </div>
              );
            }
            const index = around(block);
            const current = areas[index];
            return (
              <button
                key={block}
                onClick={() => setArea(index)}
                aria-label={`Abrir área ${current.name || index + 1}`}
                className="grid grid-cols-3 gap-[0.7cqw] rounded-[0.7cqw] outline-none transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:ring-ring"
              >
                {NINE.map((cell) =>
                  cell === CENTER ? (
                    <Square
                      key={cell}
                      text={current.name}
                      value={current.average}
                      kind="area"
                      filled={current.name !== ""}
                    />
                  ) : (
                    <Square
                      key={cell}
                      text={current.actions[around(cell)]?.title ?? ""}
                      value={current.progress[around(cell)]}
                      kind="action"
                      filled={!!current.actions[around(cell)]?.title}
                    />
                  ),
                )}
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-sm">
        <span className="text-muted-foreground">Meta de {year}: </span>
        <button
          onClick={() => setEditingGoal(true)}
          className="text-left font-medium underline-offset-4 hover:underline"
        >
          {goal}
        </button>
      </p>

      {area !== null ? (
        <AreaDialog
          key={area}
          mandalaId={mandalaId}
          area={area}
          name={areas[area].name}
          actions={areas[area].actions}
          progress={areas[area].progress}
          onClose={() => setArea(null)}
        />
      ) : null}
      {editingGoal ? (
        <GoalDialog mandalaId={mandalaId} goal={goal} onClose={() => setEditingGoal(false)} />
      ) : null}
    </>
  );
}

function Square({
  text,
  value,
  kind,
  filled,
}: {
  text: string;
  value: number | null;
  kind: "goal" | "area" | "action";
  filled: boolean;
}) {
  // Empty squares stay dark; a filled one starts dim and lights up as it is done.
  const base = kind === "action" ? 24 : 58;
  const strength = kind === "goal" ? 100 : !filled ? 0 : base + (value ?? 0) * (100 - base);
  const isAction = kind === "action";

  return (
    <span
      className={cn(
        "flex aspect-square min-w-0 items-center justify-center overflow-hidden rounded-[0.7cqw] p-[0.4cqw] text-center leading-[1.1]",
        strength >= 45 ? "text-black" : "text-foreground/85",
      )}
      style={{
        backgroundColor: `color-mix(in oklab, var(--mandala) ${strength}%, var(--muted))`,
      }}
    >
      <span
        className={cn(
          "min-w-0 max-w-full",
          // Too small to read on a phone: there the action is just its color.
          isAction && "line-clamp-4 hidden text-[1.7cqw] hyphens-auto break-words @lg:[display:-webkit-box]",
          kind === "goal" && "text-[2.9cqw] font-extrabold",
          kind === "area" && "truncate font-bold uppercase leading-normal",
        )}
        lang="pt-BR"
        style={
          kind === "area"
            ? { fontSize: `${Math.min(2.5, 13.5 / Math.max(text.length, 1))}cqw` }
            : undefined
        }
      >
        {text}
      </span>
    </span>
  );
}
