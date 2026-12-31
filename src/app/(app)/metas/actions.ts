"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { getContext } from "@/lib/auth";
import { ACTIONS, AREAS, dayOf, today } from "@/lib/mandala";
import { MANDALA_TEMPLATE } from "@/lib/mandala-template";
import { GoalFrequency } from "@/generated/prisma/client";

function refresh() {
  revalidatePath("/metas");
  revalidatePath("/");
}

/** A chart planned ahead starts counting on January 1st. */
function startDay(year: number): string {
  const first = dayOf(year, 1, 1);
  const now = today();
  return now > first ? now : first;
}

const createSchema = z.object({
  year: z.number().int(),
  goal: z.string().trim().min(1).max(120),
  template: z.boolean(),
});

export async function createMandala(input: z.input<typeof createSchema>) {
  const ctx = await getContext({ privateOnly: true });
  const { db } = ctx;
  const { year, goal, template } = createSchema.parse(input);
  const current = Number(today().slice(0, 4));
  if (year !== current && year !== current + 1) throw new Error("Ano inválido.");
  if (await db.mandala.findFirst({ where: { year } })) return refresh();

  const mandala = await db.mandala.create({ data: { year, goal } });
  const startedOn = startDay(year);
  await db.mandalaItem.createMany({
    data: Array.from({ length: AREAS }).flatMap((_, area) =>
      Array.from({ length: ACTIONS + 1 }).map((_, slot) => {
        const source = template ? MANDALA_TEMPLATE[area] : undefined;
        if (slot === 0) return { mandalaId: mandala.id, area, slot, title: source?.name ?? "" };
        const [title = "", frequency = GoalFrequency.WEEKLY, target = 1] =
          source?.actions[slot - 1] ?? [];
        return {
          mandalaId: mandala.id,
          area,
          slot,
          title,
          frequency,
          target,
          startedOn: title ? startedOn : null,
        };
      }),
    ),
  });
  await logActivity(ctx, { type: "goal.created", title: `Metas de ${year} criadas: ${goal}` });
  refresh();
}

export async function saveGoal(mandalaId: string, goal: string) {
  const { db } = await getContext({ privateOnly: true });
  await db.mandala.update({
    where: { id: mandalaId },
    data: { goal: z.string().trim().min(1).max(120).parse(goal) },
  });
  refresh();
}

const areaSchema = z.object({
  mandalaId: z.string(),
  area: z.number().int().min(0).max(AREAS - 1),
  name: z.string().trim().max(24),
  actions: z
    .array(
      z.object({
        title: z.string().trim().max(80),
        frequency: z.nativeEnum(GoalFrequency),
        target: z.number().int().min(1).max(31),
      }),
    )
    .length(ACTIONS),
});

export async function saveArea(input: z.input<typeof areaSchema>) {
  const { db } = await getContext({ privateOnly: true });
  const { mandalaId, area, name, actions } = areaSchema.parse(input);
  const mandala = await db.mandala.findUniqueOrThrow({
    where: { id: mandalaId },
    include: { items: { where: { area } } },
  });

  for (const item of mandala.items) {
    if (item.slot === 0) {
      await db.mandalaItem.update({ where: { id: item.id }, data: { title: name } });
      continue;
    }
    const { title, frequency, target } = actions[item.slot - 1];
    await db.mandalaItem.update({
      where: { id: item.id },
      data: {
        title,
        frequency,
        target: frequency === "WEEKLY" ? Math.min(target, 7) : target,
        // A square filled in later is only measured from that day on.
        startedOn: !title ? null : (item.startedOn ?? startDay(mandala.year)),
      },
    });
  }
  refresh();
}

export async function setCheck(itemId: string, day: string, done: boolean) {
  const ctx = await getContext({ privateOnly: true });
  const { db } = ctx;
  const item = await db.mandalaItem.findUniqueOrThrow({
    where: { id: itemId },
    include: { mandala: { select: { year: true } } },
  });
  const valid =
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    day <= today() &&
    day.startsWith(`${item.mandala.year}-`) &&
    item.slot > 0 &&
    item.startedOn !== null &&
    day >= item.startedOn;
  if (!valid) throw new Error("Dia inválido para esta meta.");

  if (item.frequency === "ONCE") {
    // Reached once a year, so unchecking removes it whatever the day was.
    await db.mandalaCheck.deleteMany({ where: { itemId } });
    if (done) {
      await logActivity(ctx, { type: "goal.reached", title: `Meta atingida: ${item.title}` });
    }
  }
  if (done) await db.mandalaCheck.createMany({ data: [{ itemId, day }], skipDuplicates: true });
  else await db.mandalaCheck.deleteMany({ where: { itemId, day } });
  refresh();
}

const reviewSchema = z.object({
  mandalaId: z.string(),
  month: z.number().int().min(1).max(12),
  worked: z.string().trim().max(4000),
  adjust: z.string().trim().max(4000),
});

export async function saveReview(input: z.input<typeof reviewSchema>) {
  const { db } = await getContext({ privateOnly: true });
  const { mandalaId, month, worked, adjust } = reviewSchema.parse(input);
  const { count } = await db.mandalaReview.updateMany({
    where: { mandalaId, month },
    data: { worked, adjust },
  });
  if (count === 0) {
    await db.mandalaReview.create({ data: { mandalaId, month, worked, adjust } });
  }
  refresh();
}
