import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Routine } from "@/components/goals/routine";
import { average, isAction, monthProgress, overallProgress } from "@/lib/mandala";
import { getMandala } from "@/lib/mandala-data";

export async function GoalsToday() {
  const { now, year, mandala, items } = await getMandala();
  const month = overallProgress(items, year, Number(now.slice(5, 7)), now);

  const thisMonth = Number(now.slice(5, 7));
  const areas = items
    .filter((i) => i.slot === 0 && i.title)
    .map(({ id, area, title }) => ({
      id,
      title,
      value: average(
        items.filter((i) => i.area === area).map((i) => monthProgress(i, year, thisMonth, now)),
      ),
    }));

  return (
    <section className="grid gap-3 md:grid-cols-2">
      <Link
        href="/metas"
        className="flex flex-col justify-between gap-4 rounded-lg border border-mandala/30 bg-mandala/10 p-4 transition-colors hover:border-mandala/60"
      >
        <span className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">Minha meta de {year}</span>
          <span className="text-lg font-semibold leading-snug">
            {mandala?.goal ?? "Você ainda não definiu. Monte sua mandala."}
          </span>
        </span>
        {areas.length > 0 ? (
          <span className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {areas.map((area) => (
              <span key={area.id} className="flex flex-col gap-1 text-sm">
                <span className="flex justify-between gap-2">
                  <span className="truncate">{area.title}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {area.value === null ? "–" : `${Math.round(area.value * 100)}%`}
                  </span>
                </span>
                <span className="h-1.5 overflow-hidden rounded-full bg-background/60">
                  <span
                    className="block h-full rounded-full bg-mandala"
                    style={{ width: `${(area.value ?? 0) * 100}%` }}
                  />
                </span>
              </span>
            ))}
          </span>
        ) : null}
        <span className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            {month === null ? "" : `${Math.round(month * 100)}% cumprido neste mês`}
          </span>
          <span className="flex items-center gap-1">
            {mandala ? "Abrir mandala" : "Começar"}
            <ArrowRight className="size-4" />
          </span>
        </span>
      </Link>
      {mandala ? <Routine year={year} now={now} items={items.filter(isAction)} dailyOnly /> : null}
    </section>
  );
}
