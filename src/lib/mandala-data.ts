import { cache } from "react";
import { getContext } from "@/lib/auth";
import { defaultYear, today, type GoalItem } from "@/lib/mandala";

export const getMandala = cache(async (wantedYear?: number) => {
  const { db } = await getContext({ privateOnly: true });
  const now = today();
  const years = (await db.mandala.findMany({ select: { year: true } })).map((m) => m.year);
  const year = wantedYear ?? defaultYear(now, years);

  const mandala = await db.mandala.findFirst({
    where: { year },
    include: {
      reviews: true,
      items: {
        orderBy: [{ area: "asc" }, { slot: "asc" }],
        include: { checks: { select: { day: true } } },
      },
    },
  });
  const items: GoalItem[] =
    mandala?.items.map((item) => ({
      id: item.id,
      area: item.area,
      slot: item.slot,
      title: item.title,
      frequency: item.frequency,
      target: item.target,
      startedOn: item.startedOn,
      days: item.checks.map((c) => c.day),
    })) ?? [];
  return { now, year, years, mandala, items };
});
