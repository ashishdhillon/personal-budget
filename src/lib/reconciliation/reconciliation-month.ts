function formatMonth(year: number, monthIndex: number): string {
  return `${String(year)}-${String(monthIndex + 1).padStart(2, "0")}`;
}

/** Returns the local calendar month of `now` as `YYYY-MM`. */
export function currentReconciliationMonth(now: Date = new Date()): string {
  return formatMonth(now.getFullYear(), now.getMonth());
}

/** Moves a `YYYY-MM` month by `delta` months, across year boundaries. */
export function shiftReconciliationMonth(month: string, delta: number): string {
  const [year, monthNumber] = month.split("-").map(Number);
  const shifted = new Date(year ?? 0, (monthNumber ?? 1) - 1 + delta, 1);
  return formatMonth(shifted.getFullYear(), shifted.getMonth());
}

const longMonthFormatter = new Intl.DateTimeFormat("en-US", {
  month: "long",
  timeZone: "UTC",
  year: "numeric",
});

/** Writes a `YYYY-MM` month out in full, such as "November 2026". */
export function formatReconciliationMonth(month: string): string {
  const [year, monthNumber] = month.split("-").map(Number);
  return longMonthFormatter.format(
    Date.UTC(year ?? 0, (monthNumber ?? 1) - 1, 1),
  );
}
