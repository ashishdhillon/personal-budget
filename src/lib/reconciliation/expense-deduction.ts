export interface ExpenseDeductionInput {
  cashBalance: number;
  expenseAmount: number;
  investmentBalance: number;
}

export interface ExpenseDeductionResult {
  cashBalance: number;
  investmentBalance: number;
}

/**
 * Applies an expense deduction to a ledger's cash/investment balance split.
 *
 * Expenses draw from whatever cash the ledger holds first, then from its
 * investment portion. Whatever neither can cover makes the cash balance
 * negative: ledgers are virtual, so they can be overspent. The investment
 * portion never goes below zero, and cash that is already negative is not
 * drawn on again before investments are.
 */
export function applyExpenseDeduction({
  cashBalance,
  expenseAmount,
  investmentBalance,
}: ExpenseDeductionInput): ExpenseDeductionResult {
  const fromCash = Math.min(expenseAmount, Math.max(0, cashBalance));
  const fromInvestments = Math.min(
    expenseAmount - fromCash,
    Math.max(0, investmentBalance),
  );
  const overspent = expenseAmount - fromCash - fromInvestments;

  return {
    cashBalance: cashBalance - fromCash - overspent,
    investmentBalance: investmentBalance - fromInvestments,
  };
}
