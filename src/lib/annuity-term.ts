import type { Annuity } from "@/lib/firebase/schema/annuities";

export type AnnuityTerm = Pick<Annuity, "durationMonths" | "startDate">;

/**
 * Months left in an annuity's term, counting the month of `now` (on the local
 * calendar) while a payment still falls in it: 1 in its last month, then 0.
 * `undefined` when the annuity has no end date.
 */
export function monthsRemaining(
  { durationMonths, startDate }: AnnuityTerm,
  now: Date,
): number | undefined {
  if (durationMonths === undefined) return undefined;
  const elapsed = Math.max(
    0,
    (now.getFullYear() - startDate.getFullYear()) * 12 +
      (now.getMonth() - startDate.getMonth()),
  );
  return Math.max(0, durationMonths - elapsed);
}
