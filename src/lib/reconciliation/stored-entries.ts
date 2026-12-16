import type { Reconciliation } from "@/lib/firebase/schema/reconciliations";
import type { ReconciliationInputs } from "@/lib/reconciliation/reconciliation-types";

/** The values entered on /reconcile, as the engine takes them. */
export type ReconciliationEntryValues = Pick<
  ReconciliationInputs,
  | "accountBalances"
  | "alreadyInvestedThisMonth"
  | "cardBalances"
  | "expenseAmounts"
  | "holdingBalances"
>;

/** A month's stored inputs as the engine takes them; blank if none. */
export function storedEntries(
  stored: Reconciliation | undefined,
): ReconciliationEntryValues {
  return {
    accountBalances: stored?.accountBalances ?? {},
    alreadyInvestedThisMonth: stored?.alreadyInvestedThisMonth ?? 0,
    cardBalances: stored?.cardBalances ?? {},
    expenseAmounts: stored?.expenseAmounts ?? {},
    holdingBalances: stored?.holdingBalances ?? {},
  };
}
