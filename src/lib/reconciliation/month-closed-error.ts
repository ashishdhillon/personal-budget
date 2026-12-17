/**
 * A write refused because the month is closed: it has ended and is kept as
 * fixed history, so its inputs can no longer change.
 */
export class MonthClosedError extends Error {
  constructor(month: string) {
    super(`Reconciliation month ${month} is closed`);
    this.name = "MonthClosedError";
  }
}
