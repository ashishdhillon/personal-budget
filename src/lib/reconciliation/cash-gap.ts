import { toCents } from "@/lib/reconciliation/to-cents";

export interface CashGapInputs {
  /** Cash held, adjusted for any recommended trade already decided. */
  availableCash: number;
  /** What long-term cash must hold: see `calculateLongTermMinimum`. */
  longTermMinimum: number;
  reserveTarget: number;
  shortTermTarget: number;
}

/**
 * How much more cash reconciliation needs than there is: the short-term and
 * reserve targets plus the long-term minimum, less the cash available. Never
 * below zero.
 */
export function calculateCashGap({
  availableCash,
  longTermMinimum,
  reserveTarget,
  shortTermTarget,
}: CashGapInputs): number {
  const needed = shortTermTarget + reserveTarget + longTermMinimum;
  return Math.max(0, toCents(needed - availableCash));
}
