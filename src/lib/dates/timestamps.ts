import { calendarDayOf } from "@/lib/calendar-day";

/**
 * Instants as ISO 8601 timestamps: the format instants are stored and sent in.
 * A timestamp names one instant, so it reads the same in every timezone.
 */

/** `date` as an ISO 8601 UTC timestamp, such as `2026-01-05T18:00:00.000Z`. */
export function formatIsoTimestamp(date: Date): string {
  return date.toISOString();
}

/**
 * `date` on the local clock, to the minute, as `YYYY-MM-DD-HHmm` (such as
 * `2026-12-17-1432`): safe in a file name, since it has no colons.
 */
export function formatLocalFilenameTimestamp(date: Date): string {
  const hours = date.getHours().toString().padStart(2, "0");
  const minutes = date.getMinutes().toString().padStart(2, "0");
  return `${calendarDayOf(date)}-${hours}${minutes}`;
}

/**
 * `date` on the UTC clock, to the minute, as `YYYY-MM-DD-HHmmZ` (such as
 * `2026-12-17-2232Z`): safe in a file name, and the `Z` marks it as UTC.
 */
export function formatUtcFilenameTimestamp(date: Date): string {
  return `${formatIsoTimestamp(date).slice(0, 16).replace("T", "-").replace(":", "")}Z`;
}

/** The instant an ISO 8601 timestamp names. */
export function parseIsoTimestamp(timestamp: string): Date {
  return new Date(timestamp);
}
