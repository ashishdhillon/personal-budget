import {
  type ReconciliationAccount,
  ReconciliationAccountTier,
} from "@/lib/firebase/schema/reconciliation-accounts";

import { distributeInvestmentAllocation } from "./allocation-distribution";
import { cardExpenses, missingCardIds } from "./card-expenses";
import { calculateCashGap } from "./cash-gap";
import { CASH_TIERS } from "./cash-tiers";
import { checkDataCompleteness } from "./data-completeness";
import { calculateInvestmentMargin } from "./investment-margin";
import { calculateAdjustedInvestmentRecommendation } from "./investment-recommendation";
import { applyPostureAdjustment } from "./posture-recommendation";
import type {
  ReconciliationInputs,
  ReconciliationOutcome,
} from "./reconciliation-types";
import { calculateLongTermMinimum, calculateTierTargets } from "./tier-targets";
import {
  calculateTierTransfers,
  type TierCurrentBalances,
} from "./tier-transfers";
import { toCents } from "./to-cents";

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
 * Runs a month's reconciliation from the entered balances and amounts.
 *
 * The investment margin compares the holdings' actual balances, less this
 * month's contributions, with the ledgers' investment portions at the month's
 * start (month-end portion minus the month's target), so it reflects market
 * movement rather than this month's activity. The ledgers' investment target
 * is adjusted for posture and for contributions already made. Contributions
 * only reduce a buy, never deepen a sell: like
 * `calculateAdjustedInvestmentRecommendation`, money already invested is not
 * treated as a signal to withdraw. A recommended buy leaves cash (a sell adds
 * to it) before the remaining cash is split into tier targets.
 */
export function calculateReconciliation(
  inputs: ReconciliationInputs,
): ReconciliationOutcome {
  const accounts = inputs.accounts.filter((a) => CASH_TIERS.has(a.tier));
  const { accountBalances, alreadyInvestedThisMonth, holdingBalances } = inputs;
  const completeness = checkDataCompleteness({
    accountBalances,
    accounts,
    expenseAmounts: inputs.expenseAmounts,
    expenses: inputs.expenses,
  });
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

  const postureAdjusted = applyPostureAdjustment({
    baseRecommendation: grossInvestmentTarget,
    margin: investmentMargin,
    posture: inputs.posture,
  });
  const recommendedInvestment =
    postureAdjusted > 0
      ? calculateAdjustedInvestmentRecommendation({
          alreadyInvestedThisMonth,
          grossRecommendation: postureAdjusted,
        })
      : postureAdjusted;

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
  const availableCash = totalCash - recommendedInvestment;
  // One ledger's overspending doesn't free up cash another holds.
  const ledgerCash = inputs.ledgers.reduce(
    (sum, l) => sum + Math.max(0, l.cashBalance),
    0,
  );
  const longTermMinimum = calculateLongTermMinimum(accounts, ledgerCash);
  const tierTargets = calculateTierTargets({
    accounts,
    expenseAmounts: inputs.expenseAmounts,
    expenses: [
      ...inputs.expenses,
      ...cardExpenses(inputs.cards, inputs.cardBalances),
    ],
    longTermMinimum,
    totalCash: availableCash,
  });
  const cashGap = calculateCashGap({
    availableCash,
    longTermMinimum,
    reserveTarget: tierTargets.reserve,
    shortTermTarget: tierTargets.shortTerm,
  });

  return {
    completeness,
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
      unallocatedCash: tierTargets.longTerm - longTermMinimum,
    },
  };
}
