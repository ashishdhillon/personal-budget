import {
  formatIsoMonthLong,
  formatLocalIsoMonth,
  shiftIsoMonth,
} from "@/lib/dates";

/** Returns the local calendar month of `now` as `YYYY-MM`. */
export function currentReconciliationMonth(now: Date = new Date()): string {
  return formatLocalIsoMonth(now);
}

/**
 * The furthest month ahead a reconciliation can be opened, as `YYYY-MM`: the
 * month after the local month of `now`. Bills and spending further ahead than
 * that aren't known yet.
 */
export function latestReconciliationMonth(now: Date = new Date()): string {
  return shiftIsoMonth(formatLocalIsoMonth(now), 1);
}

/** Moves a `YYYY-MM` month by `delta` months, across year boundaries. */
export function shiftReconciliationMonth(month: string, delta: number): string {
  return shiftIsoMonth(month, delta);
}

/** Writes a `YYYY-MM` month out in full, such as "November 2026". */
export function formatReconciliationMonth(month: string): string {
  return formatIsoMonthLong(month);
}
