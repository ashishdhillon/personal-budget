/**
 * Instants as ISO 8601 timestamps: the format instants are stored and sent in.
 * A timestamp names one instant, so it reads the same in every timezone.
 */

/** `date` as an ISO 8601 UTC timestamp, such as `2026-01-05T18:00:00.000Z`. */
export function formatIsoTimestamp(date: Date): string {
  return date.toISOString();
}

/** The instant an ISO 8601 timestamp names. */
export function parseIsoTimestamp(timestamp: string): Date {
  return new Date(timestamp);
}
