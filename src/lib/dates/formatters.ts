/**
 * Display formatters for instants. Every `Intl.DateTimeFormat` lives in
 * `@/lib/dates` (the `local/no-ad-hoc-date-format` lint rule keeps them out of
 * other files), so the same display is always formatted the same way.
 */

/** An instant's date and time, in the user's own locale and timezone. */
export const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

/** The local calendar month an instant falls in, such as "Jan 2026". */
export const monthYearFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
});

/** An instant's date, in the user's own locale and timezone. */
export const localDateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
});
