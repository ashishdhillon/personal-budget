import { isIsoMonth } from "@/lib/dates";

/** The Reconcile page, which opens the current month. */
export const RECONCILE_PATH = "/reconcile";

/** The Reconcile page open on a `YYYY-MM` month: `/reconcile/YYYY/MM`. */
export function reconcileHref(month: string): string {
  return `${RECONCILE_PATH}/${month.replace("-", "/")}`;
}

/** The `YYYY-MM` month `reconcileHref` put in `pathname`, if it is a real one. */
export function reconcileMonthInPath(pathname: string): string | undefined {
  const [, year, month] = /^\/reconcile\/(\d+)\/(\d+)$/.exec(pathname) ?? [];
  const isoMonth = `${year ?? ""}-${month ?? ""}`;
  return isIsoMonth(isoMonth) ? isoMonth : undefined;
}
