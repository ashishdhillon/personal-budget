import {
  formatIsoMonthLong,
  formatLocalIsoMonth,
  shiftIsoMonth,
} from "@/lib/dates";

/** Returns the local calendar month of `now` as `YYYY-MM`. */
export function currentReconciliationMonth(now: Date = new Date()): string {
  return formatLocalIsoMonth(now);
}

/** Moves a `YYYY-MM` month by `delta` months, across year boundaries. */
export function shiftReconciliationMonth(month: string, delta: number): string {
  return shiftIsoMonth(month, delta);
}

/** Writes a `YYYY-MM` month out in full, such as "November 2026". */
export function formatReconciliationMonth(month: string): string {
  return formatIsoMonthLong(month);
}
