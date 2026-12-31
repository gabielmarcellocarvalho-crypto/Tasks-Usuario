import type { GoalFrequency } from "@/generated/prisma/client";

export const AREAS = 8;
export const ACTIONS = 8;
/** The method asks for a daily list of at most ten items. */
export const MAX_DAILY = 10;

export const MONTHS = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

export type GoalItem = {
  id: string;
  area: number;
  slot: number;
  title: string;
  frequency: GoalFrequency;
  target: number;
  startedOn: string | null;
  /** YYYY-MM-DD, any order. */
  days: string[];
};

// Days are plain YYYY-MM-DD strings, which compare correctly as text.
const pad = (n: number) => String(n).padStart(2, "0");
export const dayOf = (year: number, month: number, day: number) =>
  `${year}-${pad(month)}-${pad(day)}`;

/** Today in Brazil: the server runs in UTC, where the day turns at 21h. */
export function today(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

export function addDays(day: string, amount: number): string {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function monthRange(year: number, month: number) {
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { start: dayOf(year, month, 1), end: dayOf(year, month, last) };
}

/** Monday to Sunday. */
export function weekRange(day: string) {
  const weekday = (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7;
  const start = addDays(day, -weekday);
  return { start, end: addDays(start, 6) };
}

const daysBetween = (start: string, end: string) =>
  Math.round((Date.parse(`${end}T12:00:00Z`) - Date.parse(`${start}T12:00:00Z`)) / 86_400_000) + 1;

const maxDay = (a: string, b: string) => (a > b ? a : b);
const minDay = (a: string, b: string) => (a < b ? a : b);

export function countIn(item: GoalItem, range: { start: string; end: string }): number {
  const start = maxDay(range.start, item.startedOn ?? range.start);
  return item.days.filter((d) => d >= start && d <= range.end).length;
}

export const isAction = (item: GoalItem) => item.slot > 0 && item.title !== "";

/**
 * How much of an action was done in a month, 0 to 1. Null when there is
 * nothing to measure yet (empty square, future month, before it started).
 */
export function monthProgress(
  item: GoalItem,
  year: number,
  month: number,
  now: string,
): number | null {
  if (!isAction(item) || !item.startedOn) return null;
  const range = monthRange(year, month);
  const start = maxDay(range.start, item.startedOn);
  let end = minDay(range.end, now);
  if (start > end) return null;

  if (item.frequency === "ONCE") return item.days.some((d) => d <= range.end) ? 1 : 0;

  const done = countIn(item, { start, end });
  if (item.frequency === "MONTHLY") return Math.min(1, done / item.target);

  // Today only counts against you once it is over.
  if (end === now && !item.days.includes(now)) end = addDays(end, -1);
  const days = start > end ? 0 : daysBetween(start, end);
  if (days === 0) return null;
  const expected =
    item.frequency === "DAILY" ? days : Math.max(1, Math.round((item.target * days) / 7));
  return Math.min(1, done / expected);
}

export function average(values: (number | null)[]): number | null {
  const known = values.filter((v): v is number => v !== null);
  return known.length ? known.reduce((sum, v) => sum + v, 0) / known.length : null;
}

/** One-off goals are left out: they are reached once, not kept up every month. */
export function overallProgress(items: GoalItem[], year: number, month: number, now: string) {
  return average(
    items.filter((i) => i.frequency !== "ONCE").map((i) => monthProgress(i, year, month, now)),
  );
}

export function frequencyLabel({ frequency, target }: Pick<GoalItem, "frequency" | "target">) {
  if (frequency === "DAILY") return "Todo dia";
  if (frequency === "WEEKLY") return `${target}x por semana`;
  if (frequency === "MONTHLY") return `${target}x por mês`;
  return "Meta única";
}

/** In December, with nothing set up for this year, the chart to plan is next year's. */
export function defaultYear(now: string, years: number[]): number {
  const year = Number(now.slice(0, 4));
  return !years.includes(year) && now.slice(5, 7) === "12" ? year + 1 : year;
}
