import { type AnnuityTerm, monthsRemaining } from "@/lib/annuity-term";
import type { Annuity } from "@/lib/firebase/schema/annuities";

export type AnnuityForTotals = AnnuityTerm & Pick<Annuity, "monthlyAmount">;

export interface ActiveAnnuitiesSummary {
  count: number;
  monthlyTotal: number;
}

/**
 * How many annuities are still being paid in the month of `now`, and what they
 * come to each month. One whose term has ended is left out.
 */
export function summarizeActiveAnnuities(
  annuities: AnnuityForTotals[],
  now: Date,
): ActiveAnnuitiesSummary {
  const active = annuities.filter(
    (annuity) => monthsRemaining(annuity, now) !== 0,
  );
  return {
    count: active.length,
    monthlyTotal: active.reduce(
      (sum, annuity) => sum + annuity.monthlyAmount,
      0,
    ),
  };
}
