import Link from "next/link";
import { MONTHS } from "@/lib/mandala";
import { cn } from "@/lib/utils";

export function MonthStrip({
  year,
  month,
  progress,
}: {
  year: number;
  month: number;
  progress: (number | null)[];
}) {
  return (
    <nav aria-label="Meses" className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
      {MONTHS.map((name, i) => {
        const value = progress[i];
        return (
          <Link
            key={name}
            href={`/metas?ano=${year}&mes=${i + 1}`}
            scroll={false}
            aria-current={month === i + 1 ? "page" : undefined}
            aria-label={`${name}: ${value === null ? "sem dados" : `${Math.round(value * 100)}%`}`}
            className={cn(
              "flex flex-col gap-1 rounded-md border border-border bg-card px-2 py-1.5 text-xs text-muted-foreground hover:text-foreground",
              month === i + 1 && "border-mandala/60 text-foreground",
            )}
          >
            <span>{name.slice(0, 3)}</span>
            <span className="text-[11px] tabular-nums">
              {value === null ? "–" : `${Math.round(value * 100)}%`}
            </span>
            <span className="h-1 overflow-hidden rounded-full bg-muted">
              <span
                className="block h-full rounded-full bg-mandala"
                style={{ width: `${(value ?? 0) * 100}%` }}
              />
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
