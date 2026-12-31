import type { CalendarWeek } from "./types";

export const MIN_MONTH_KEY = "2027-01";

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getMonthKey(dateStr?: string): string {
  if (dateStr && /^\d{4}-\d{2}/.test(dateStr)) {
    return dateStr.slice(0, 7);
  }
  const now = new Date();
  const current = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  return current < MIN_MONTH_KEY ? MIN_MONTH_KEY : current;
}

export function getTodayISO(): string {
  return toISODate(new Date());
}

export function getPreviousMonthKey(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(y, m - 2, 1);
  const prev = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  return prev < MIN_MONTH_KEY ? MIN_MONTH_KEY : prev;
}

export function getNextMonthKey(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(y, m, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

export function formatShortMonth(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString("en-IN", { month: "short" });
}

export function formatShortDate(dateStr: string): string {
  const [y, m, day] = dateStr.split("-").map(Number);
  const d = new Date(y, m - 1, day);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

/**
 * Splits a calendar month into real Monday–Sunday weeks (4–5 weeks, never losing trailing days).
 */
export function getCalendarWeeksForMonth(monthKey: string): CalendarWeek[] {
  const [year, month] = monthKey.split("-").map(Number);
  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0);
  const weeks: CalendarWeek[] = [];

  let cursor = new Date(firstDay);
  let weekNumber = 1;

  while (cursor <= lastDay) {
    const start = new Date(cursor);
    // Find Sunday of this week (or last day of month)
    const dayOfWeek = cursor.getDay(); // 0=Sun, 1=Mon...
    const daysUntilSunday = dayOfWeek === 0 ? 0 : 7 - dayOfWeek;
    const end = new Date(cursor);
    end.setDate(cursor.getDate() + daysUntilSunday);
    if (end > lastDay) {
      end.setTime(lastDay.getTime());
    }

    const startDate = toISODate(start);
    const endDate = toISODate(end);
    weeks.push({
      weekNumber,
      startDate,
      endDate,
      weekKey: `${monthKey}-W${weekNumber}`,
      label: `${formatShortDate(startDate)} – ${formatShortDate(endDate)}`,
    });

    cursor = new Date(end);
    cursor.setDate(end.getDate() + 1);
    weekNumber += 1;
  }

  return weeks;
}

export function getCurrentWeekNumber(monthKey: string, refDate?: string): number {
  const today = refDate ?? getTodayISO();
  const weeks = getCalendarWeeksForMonth(monthKey);
  const found = weeks.find((w) => today >= w.startDate && today <= w.endDate);
  return found ? found.weekNumber : 1;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function getRecentMonthKeys(currentMonthKey: string, count = 4): string[] {
  const keys: string[] = [];
  let cursor = currentMonthKey < MIN_MONTH_KEY ? MIN_MONTH_KEY : currentMonthKey;
  for (let i = 0; i < count; i++) {
    if (!keys.includes(cursor) && cursor >= MIN_MONTH_KEY) {
      keys.unshift(cursor);
    }
    const prev = getPreviousMonthKey(cursor);
    if (prev === cursor) break;
    cursor = prev;
  }
  return keys;
}
