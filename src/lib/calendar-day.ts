import { z } from "zod";

/**
 * A calendar day with no time or timezone, as `YYYY-MM-DD` (e.g. a picked
 * transaction date). It means the same day wherever it is read, and two of
 * them compare and sort correctly as plain strings.
 */
export type CalendarDay = string;

const CALENDAR_DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function pad(value: number, length: number): string {
  return String(value).padStart(length, "0");
}

/** Whether `value` is a real calendar day written as `YYYY-MM-DD`. */
export function isCalendarDay(value: string): boolean {
  const match = CALENDAR_DAY_PATTERN.exec(value);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number) as [
    number,
    number,
    number,
  ];
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export const calendarDaySchema = z
  .string()
  .refine(isCalendarDay, { error: "Expected a YYYY-MM-DD calendar day" });

/** The calendar day `date` falls on in the local timezone. */
export function calendarDayOf(date: Date): CalendarDay {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`;
}

/** The calendar day UTC is on at `date`. */
function utcCalendarDayOf(date: Date): CalendarDay {
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1, 2)}-${pad(date.getUTCDate(), 2)}`;
}

const HOUR_MS = 60 * 60 * 1000;

/**
 * Whether `day` is today somewhere on Earth at `now`: on or after the day in
 * the furthest timezone behind UTC (UTC−12) and on or before the day in the
 * furthest ahead (UTC+14). A server, which can't know the user's timezone,
 * accepts the user's today with this.
 */
export function isTodaySomewhere(day: CalendarDay, now: Date): boolean {
  return (
    day >= utcCalendarDayOf(new Date(now.getTime() - 12 * HOUR_MS)) &&
    day <= utcCalendarDayOf(new Date(now.getTime() + 14 * HOUR_MS))
  );
}

/** Today in the local timezone. */
export function todayCalendarDay(): CalendarDay {
  return calendarDayOf(new Date());
}

// A calendar day has no timezone, so it is formatted as UTC midnight in UTC:
// the result never depends on the reader's zone.
const calendarDayFormatter = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
  year: "numeric",
});

/** A calendar day for display, e.g. "Dec 3, 2026". */
export function formatCalendarDay(day: CalendarDay): string {
  const [year, month, date] = day.split("-").map(Number) as [
    number,
    number,
    number,
  ];
  const utc = new Date(0);
  utc.setUTCFullYear(year, month - 1, date);
  return calendarDayFormatter.format(utc);
}

/** The `YYYY-MM` month a calendar day falls in. */
export function calendarDayMonth(day: CalendarDay): string {
  return day.slice(0, 7);
}

/** Months since year 0 of the month a calendar day falls in. */
export function calendarDayMonthIndex(day: CalendarDay): number {
  return Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;
}
