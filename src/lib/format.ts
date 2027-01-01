export function formatDuration(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = Math.floor(totalSeconds % 60);
  if (h > 0) return `${h}h ${String(m).padStart(2, "0")}m`;
  if (m > 0) return `${m}m ${String(s).padStart(2, "0")}s`;
  return `${s}s`;
}

export function formatClock(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = Math.floor(totalSeconds % 60);
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

// The server runs in UTC, where the day turns at 21h in Brazil. Everything that
// depends on "which day is it" goes through this time zone explicitly.
// Brazil has had no daylight saving time since 2019, hence the fixed offset.
const TIME_ZONE = "America/Sao_Paulo";
const UTC_OFFSET = "-03:00";

const dayFormatter = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE });
const clockFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
});

/** Calendar day in Brazil, as YYYY-MM-DD. */
export function localDay(date: Date | string = new Date()): string {
  return dayFormatter.format(new Date(date));
}

/** Time of day in Brazil, as HH:mm. */
export function localTime(date: Date | string): string {
  return clockFormatter.format(new Date(date));
}

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
  day: "2-digit",
  month: "2-digit",
});

const dateFormatterFull = new Intl.DateTimeFormat("pt-BR", {
  timeZone: TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const timeFormatter = new Intl.DateTimeFormat("pt-BR", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
});

/** For a task's due date, which is a plain day stored as UTC midnight. */
export function formatDate(date: Date | string): string {
  return dateFormatter.format(new Date(date));
}

export function formatDateFull(date: Date | string): string {
  return dateFormatterFull.format(new Date(date));
}

export function formatTime(date: Date | string): string {
  return timeFormatter.format(new Date(date));
}

/** The moment the day starts in Brazil. Use it to compare with real timestamps. */
export function startOfDay(date: Date = new Date()): Date {
  return new Date(`${localDay(date)}T00:00:00${UTC_OFFSET}`);
}

/**
 * Today as task due dates are stored (UTC midnight of the day). Use it to
 * compare with `dueDate`, never with real timestamps.
 */
export function dueToday(): { start: Date; end: Date } {
  const day = localDay();
  return { start: new Date(`${day}T00:00:00Z`), end: new Date(`${day}T23:59:59.999Z`) };
}

/** A form or API value to a task due date. Null when it is not a date. */
export function parseDueDate(value: string): Date | null {
  const hasOffset = /T.*(Z|[+-]\d{2}:?\d{2})$/.test(value);
  const isUtcMidnight = /T00:00(:00(\.0+)?)?Z$/.test(value);
  const instant = new Date(value);
  if (Number.isNaN(instant.getTime())) return null;
  const day = hasOffset && !isUtcMidnight ? localDay(instant) : value.slice(0, 10);
  const date = new Date(`${day}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** A form or API value to a deadline. A plain day means the end of that day. */
export function parseDueAt(value: string): Date | null {
  const full = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T23:59:00` : value;
  const hasOffset = /(Z|[+-]\d{2}:?\d{2})$/.test(full.slice(10));
  const date = new Date(hasOffset ? full : `${full}${UTC_OFFSET}`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function relativeTimeFromNow(date: Date | string): string {
  const target = new Date(date).getTime();
  const diffMs = target - Date.now();
  const diffSec = Math.round(diffMs / 1000);
  const abs = Math.abs(diffSec);

  const units: [number, string][] = [
    [60, "segundo"],
    [60, "minuto"],
    [24, "hora"],
    [30, "dia"],
    [12, "mês"],
    [Number.POSITIVE_INFINITY, "ano"],
  ];

  let value = abs;
  let unit = "segundo";
  let acc = 1;
  for (const [amount, name] of units) {
    if (value < amount) {
      unit = name;
      break;
    }
    value = Math.floor(value / amount);
    acc *= amount;
    unit = name;
  }

  const plural = value === 1 ? unit : unit === "mês" ? "meses" : `${unit}s`;
  return diffSec >= 0 ? `em ${value} ${plural}` : `há ${value} ${plural}`;
}

export function countdownParts(target: Date | string) {
  const diffMs = new Date(target).getTime() - Date.now();
  const expired = diffMs <= 0;
  const abs = Math.abs(diffMs);
  const days = Math.floor(abs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((abs / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((abs / (1000 * 60)) % 60);
  return { expired, days, hours, minutes };
}
