import {
  type ReconciliationAccount,
  ReconciliationAccountTier,
} from "@/lib/firebase/schema/reconciliation-accounts";
import { distributeInvestmentAllocation } from "@/lib/reconciliation/allocation-distribution";
import {
  cardExpenses,
  missingCardIds,
} from "@/lib/reconciliation/card-expenses";
import { calculateCashGap } from "@/lib/reconciliation/cash-gap";
import { CASH_TIERS } from "@/lib/reconciliation/cash-tiers";
import { checkDataCompleteness } from "@/lib/reconciliation/data-completeness";
import { findEstimatedExpenseIds } from "@/lib/reconciliation/estimated-expenses";
import { withFixedAmounts } from "@/lib/reconciliation/fixed-expenses";
import { calculateInvestmentMargin } from "@/lib/reconciliation/investment-margin";
import { recommendTrade } from "@/lib/reconciliation/posture-recommendation";
import type {
  ReconciliationInputs,
  ReconciliationOutcome,
} from "@/lib/reconciliation/reconciliation-types";
import {
  calculateLongTermMinimum,
  calculateTierTargets,
} from "@/lib/reconciliation/tier-targets";
import {
  calculateTierTransfers,
  type TierCurrentBalances,
} from "@/lib/reconciliation/tier-transfers";
import { toCents } from "@/lib/reconciliation/to-cents";

function sumTier(
  accounts: ReconciliationAccount[],
  accountBalances: Record<string, number | undefined>,
  tier: ReconciliationAccountTier,
): number {
  return accounts
    .filter((a) => a.tier === tier)
    .reduce((sum, a) => sum + (accountBalances[a.id] ?? 0), 0);
}

/**
 * Runs a month's reconciliation from the entered balances and amounts. A fixed
 * expense counts at its `keptExpenseAmounts` or current amount, whatever
 * `expenseAmounts` has for it. A variable expense with no amount entered counts
 * at its expected amount and is listed in `estimatedExpenseIds`.
 *
 * The investment margin compares the holdings' actual balances, less this
 * month's contributions, with the ledgers' investment portions at the month's
 * start (month-end portion minus the month's target), so it reflects market
 * movement rather than this month's activity. The cash gap before any trade is
 * worked out next, because `recommendTrade` sells by it under some postures. A
 * recommended buy leaves cash (a sell adds to it) before the remaining cash is
 * split into tier targets, and any gap left after the trade is in the result.
 */
export function calculateReconciliation(
  inputs: ReconciliationInputs,
): ReconciliationOutcome {
  const accounts = inputs.accounts.filter((a) => CASH_TIERS.has(a.tier));
  const { accountBalances, alreadyInvestedThisMonth, holdingBalances } = inputs;
  const expenseAmounts = withFixedAmounts(
    inputs.expenseAmounts,
    inputs.expenses,
    inputs.keptExpenseAmounts,
  );
  const completeness = checkDataCompleteness({ accountBalances, accounts });
  const estimatedExpenseIds = findEstimatedExpenseIds(
    expenseAmounts,
    inputs.expenses,
  );
  const missingHoldingIds = inputs.holdings
    .filter((h) => holdingBalances[h.id] === undefined)
    .map((h) => h.id);
  const missingCards = missingCardIds(inputs.cards, inputs.cardBalances);
  const holdingsNeeded =
    inputs.holdings.length === 0 &&
    inputs.ledgers.some(
      (l) =>
        toCents(l.investmentBalance) !== 0 ||
        toCents(l.monthlyInvestmentTarget) !== 0,
    );
  if (
    accounts.length === 0 ||
    holdingsNeeded ||
    !completeness.isComplete ||
    missingCards.length > 0 ||
    missingHoldingIds.length > 0
  ) {
    return {
      completeness,
      estimatedExpenseIds,
      holdingsNeeded,
      missingCardIds: missingCards,
      missingHoldingIds,
      result: undefined,
    };
  }

  const grossInvestmentTarget = inputs.ledgers.reduce(
    (sum, l) => sum + l.monthlyInvestmentTarget,
    0,
  );
  const { margin } = calculateInvestmentMargin({
    accountSnapshots: inputs.holdings.map((h) => ({
      accountId: h.id,
      balance: holdingBalances[h.id] ?? 0,
    })),
    ledgerInvestmentPortions: inputs.ledgers.map((l) => ({
      investmentBalance: l.investmentBalance - l.monthlyInvestmentTarget,
      ledgerId: l.ledgerId,
    })),
  });
  const investmentMargin = margin - alreadyInvestedThisMonth;

  const cashBalances: TierCurrentBalances = {
    longTerm: sumTier(
      accounts,
      accountBalances,
      ReconciliationAccountTier.LongTerm,
    ),
    reserve: sumTier(
      accounts,
      accountBalances,
      ReconciliationAccountTier.Reserve,
    ),
    shortTerm: sumTier(
      accounts,
      accountBalances,
      ReconciliationAccountTier.ShortTerm,
    ),
  };
  const totalCash =
    cashBalances.longTerm + cashBalances.reserve + cashBalances.shortTerm;
  // One ledger's overspending doesn't free up cash another holds.
  const ledgerCash = inputs.ledgers.reduce(
    (sum, l) => sum + Math.max(0, l.cashBalance),
    0,
  );
  const longTermMinimum = calculateLongTermMinimum(accounts, ledgerCash);
  const targetsWith = (cash: number) =>
    calculateTierTargets({
      accounts,
      expenseAmounts,
      expenses: [
        ...inputs.expenses,
        ...cardExpenses(inputs.cards, inputs.cardBalances),
      ],
      longTermMinimum,
      totalCash: cash,
    });
  const gapWith = (cash: number) => {
    const { reserve, shortTerm } = targetsWith(cash);
    return calculateCashGap({
      availableCash: cash,
      longTermMinimum,
      reserveTarget: reserve,
      shortTermTarget: shortTerm,
    });
  };

  const trade = recommendTrade({
    alreadyInvestedThisMonth,
    cashGap: gapWith(totalCash),
    ledgerTarget: inputs.ledgers.length > 0 ? grossInvestmentTarget : undefined,
    margin: investmentMargin,
    posture: inputs.posture,
  });
  const recommendedInvestment = trade.amount;
  const availableCash = totalCash - recommendedInvestment;
  const tierTargets = targetsWith(availableCash);
  const cashGap = gapWith(availableCash);

  return {
    completeness,
    estimatedExpenseIds,
    holdingsNeeded,
    missingCardIds: missingCards,
    missingHoldingIds,
    result: {
      cashBalances,
      cashGap,
      grossInvestmentTarget,
      holdingAllocations:
        recommendedInvestment > 0
          ? distributeInvestmentAllocation(
              inputs.holdings.map((h) => ({
                accountId: h.id,
                currentBalance: holdingBalances[h.id] ?? 0,
                targetPercent: h.targetPercent,
              })),
              recommendedInvestment,
            )
          : [],
      investmentMargin,
      ledgerCash,
      recommendedInvestment,
      tierTargets,
      tierTransfers: calculateTierTransfers({
        currentBalances: cashBalances,
        recommendedInvestment,
        targets: tierTargets,
      }),
      trade,
      unallocatedCash: tierTargets.longTerm - longTermMinimum,
    },
  };
}
