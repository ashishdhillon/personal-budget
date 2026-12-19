import type { Annuity } from "@/lib/firebase/schema/annuities";

/** What every annuity pays together each month. */
export function totalMonthlyAmount(
  annuities: Pick<Annuity, "monthlyAmount">[],
): number {
  return annuities.reduce((sum, annuity) => sum + annuity.monthlyAmount, 0);
}
