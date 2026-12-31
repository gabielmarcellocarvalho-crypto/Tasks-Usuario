import Link from "next/link";
import { CreateMandala } from "@/components/goals/create-mandala";
import { MandalaGrid } from "@/components/goals/mandala-grid";
import { MonthReview } from "@/components/goals/month-review";
import { MonthStrip } from "@/components/goals/month-strip";
import { Routine } from "@/components/goals/routine";
import { getMandala } from "@/lib/mandala-data";
import { isAction, MAX_DAILY, MONTHS, overallProgress } from "@/lib/mandala";
import { cn } from "@/lib/utils";

export default async function MetasPage({
  searchParams,
}: {
  searchParams: Promise<{ ano?: string; mes?: string }>;
}) {
  const { ano, mes } = await searchParams;
  const { now, year, years, mandala, items } = await getMandala(
    /^\d{4}$/.test(ano ?? "") ? Number(ano) : undefined,
  );
  const currentYear = Number(now.slice(0, 4));
  const tabs = [...new Set([...years, currentYear, currentYear + 1])].sort();

  const defaultMonth = year === currentYear ? Number(now.slice(5, 7)) : year < currentYear ? 12 : 1;
  const month = /^([1-9]|1[0-2])$/.test(mes ?? "") ? Number(mes) : defaultMonth;

  const actions = items.filter(isAction);
  const once = actions.filter((i) => i.frequency === "ONCE");
  const daily = actions.filter((i) => i.frequency === "DAILY").length;
  const review = mandala?.reviews.find((r) => r.month === month);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex gap-1.5">
        {tabs.map((tab) => (
          <Link
            key={tab}
            href={`/metas?ano=${tab}`}
            className={cn(
              "rounded-md border border-border px-3 py-1 text-sm tabular-nums text-muted-foreground hover:text-foreground",
              tab === year && "border-mandala/50 bg-mandala/15 text-foreground",
            )}
          >
            {tab}
          </Link>
        ))}
      </div>

      {!mandala ? (
        year >= currentYear ? (
          <CreateMandala key={year} year={year} />
        ) : (
          <p className="text-sm text-muted-foreground">Você não tem metas salvas em {year}.</p>
        )
      ) : (
        <>
          <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <section className="flex flex-col gap-3">
              <MonthStrip
                year={year}
                month={month}
                progress={MONTHS.map((_, i) => overallProgress(items, year, i + 1, now))}
              />
              <MandalaGrid
                mandalaId={mandala.id}
                goal={mandala.goal}
                year={year}
                month={month}
                now={now}
                items={items}
              />
              <p className="text-xs text-muted-foreground">
                Quanto mais forte o amarelo, mais você cumpriu em {MONTHS[month - 1].toLowerCase()}.
                Toque em uma área para ver ou editar as 8 ações.
                {once.length > 0
                  ? ` Metas únicas: ${once.filter((i) => i.days.length > 0).length} de ${once.length} atingidas.`
                  : ""}
              </p>
            </section>

            <section className="flex flex-col gap-3">
              {daily > MAX_DAILY ? (
                <p className="rounded-md border border-status-warning/40 bg-status-warning/10 px-3 py-2 text-xs">
                  Você tem {daily} ações diárias. O método sugere no máximo {MAX_DAILY}: passe
                  algumas para semanais.
                </p>
              ) : null}
              <Routine year={year} now={now} items={actions} />
            </section>
          </div>

          <MonthReview
            key={`${year}-${month}`}
            mandalaId={mandala.id}
            month={month}
            worked={review?.worked ?? ""}
            adjust={review?.adjust ?? ""}
          />
        </>
      )}
    </div>
  );
}
