import type { ReconciliationAccount } from "@/lib/firebase/schema/reconciliation-accounts";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import type { ReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";

export interface TierTargetInputs {
  accounts: ReconciliationAccount[];
  expenseAmounts: Record<string, number | undefined>;
  expenses: ReconciliationExpense[];
  /** What long-term cash must hold: see `calculateLongTermMinimum`. */
  longTermMinimum: number;
  totalCash: number;
}

export interface TierTargets {
  longTerm: number;
  reserve: number;
  shortTerm: number;
}

function sumFloats(
  accounts: ReconciliationAccount[],
  tier: ReconciliationAccountTier,
): number {
  return accounts
    .filter((a) => a.tier === tier)
    .reduce((sum, a) => sum + (a.targetFloat ?? 0), 0);
}

/**
 * The least long-term cash should hold: its accounts' optional floats plus the
 * ledgers' cash portions.
 */
export function calculateLongTermMinimum(
  accounts: ReconciliationAccount[],
  ledgerCash: number,
): number {
  return sumFloats(accounts, ReconciliationAccountTier.LongTerm) + ledgerCash;
}

/**
 * Calculates the target balance for each cash account tier:
 *  - Short-term: sum of ShortTerm account targetFloats + StatementBalance expense amounts
 *  - Reserve: sum of Reserve account targetFloats + RunningBalance expense amounts
 *  - Long-term: totalCash − shortTerm − reserve (the remainder), but never less
 *    than its minimum. `calculateCashGap` gives any shortfall.
 *
 * NotSetAside expenses are covered elsewhere and count toward no target.
 * For the others, uses the entered expenseAmount when available, falling back to typicalAmount.
 */
export function calculateTierTargets({
  accounts,
  expenseAmounts,
  expenses,
  longTermMinimum,
  totalCash,
}: TierTargetInputs): TierTargets {
  const shortTermFloat = sumFloats(
    accounts,
    ReconciliationAccountTier.ShortTerm,
  );

  const reserveFloat = sumFloats(accounts, ReconciliationAccountTier.Reserve);

  const statementBillsTotal = expenses
    .filter((e) => e.type === ReconciliationExpenseType.StatementBalance)
    .reduce((sum, e) => sum + (expenseAmounts[e.id] ?? e.typicalAmount), 0);

  const runningBillsTotal = expenses
    .filter((e) => e.type === ReconciliationExpenseType.RunningBalance)
    .reduce((sum, e) => sum + (expenseAmounts[e.id] ?? e.typicalAmount), 0);

  const shortTerm = shortTermFloat + statementBillsTotal;
  const reserve = reserveFloat + runningBillsTotal;
  const longTerm = Math.max(totalCash - shortTerm - reserve, longTermMinimum);

  return { longTerm, reserve, shortTerm };
}
