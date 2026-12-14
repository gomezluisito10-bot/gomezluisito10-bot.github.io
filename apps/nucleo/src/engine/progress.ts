export type LogEntry = {
  /** Local calendar day, YYYY-MM-DD. */
  day: string;
  program: string;
  level: number;
  /** Seconds actually trained. */
  seconds: number;
  completed: boolean;
};

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar day for a date, so a session at 11 pm counts for that night, not UTC's tomorrow. */
export const dayKey = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const addDays = (d: Date, n: number): Date => {
  const c = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  c.setDate(c.getDate() + n);
  return c;
};

const completedDays = (log: LogEntry[]) => new Set(log.filter(e => e.completed).map(e => e.day));

/**
 * Days in a row with at least one finished session. Today without a session yet
 * doesn't break the streak; it is still running from yesterday.
 */
export function streak(log: LogEntry[], today: Date): number {
  const days = completedDays(log);
  let cursor = days.has(dayKey(today)) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(dayKey(cursor))) { n++; cursor = addDays(cursor, -1); }
  return n;
}

export type DayTotal = { day: string; minutes: number; sessions: number };

/** One entry per day for the `count` days ending today, oldest first. */
export function lastDays(log: LogEntry[], today: Date, count: number): DayTotal[] {
  const out: DayTotal[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const day = dayKey(addDays(today, -i));
    const entries = log.filter(e => e.day === day);
    out.push({
      day,
      minutes: Math.round(entries.reduce((s, e) => s + e.seconds, 0) / 6) / 10,
      sessions: entries.filter(e => e.completed).length
    });
  }
  return out;
}

export const totalMinutes = (log: LogEntry[]): number =>
  Math.round(log.reduce((s, e) => s + e.seconds, 0) / 60);

export const doneToday = (log: LogEntry[], today: Date): number =>
  log.filter(e => e.completed && e.day === dayKey(today)).length;
