import { z } from "zod";

import { formatIsoTimestamp, parseIsoTimestamp } from "@/lib/dates";
import { Posture } from "@/lib/firebase/schema/investments";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import {
  ruleMatchesLedgers,
  TRADE_RULES,
  type TradeBreakdown,
} from "@/lib/reconciliation/posture-recommendation";
import type { ReconciliationResult } from "@/lib/reconciliation/reconciliation-types";
import { withCashGap } from "@/lib/reconciliation/saved-result";

/**
 * A month's saved reconciliation: the values entered on /reconcile and, when
 * they were complete, the result computed from them at save time. Stored at
 * `users/{uid}/reconciliations/{YYYY-MM}`, one record per month, so the saved
 * months form the history Reporting charts.
 */

const amountsSchema = z.record(z.string(), z.number());

const tierAmountsSchema = z.object({
  longTerm: z.number(),
  reserve: z.number(),
  shortTerm: z.number(),
});

const tierTransferSchema = z.object({
  amount: z.number(),
  from: z.enum(ReconciliationAccountTier),
  to: z.enum(ReconciliationAccountTier),
});

// RTDB drops an undefined field, so no ledgers reads back as an absent target.
const tradeSchema = z
  .object({
    ahead: z.number(),
    alreadyInvestedThisMonth: z.number(),
    amount: z.number(),
    cashGap: z.number(),
    ledgerTarget: z.number().optional(),
    margin: z.number(),
    posture: z.enum(Posture),
    rule: z.enum(TRADE_RULES),
  })
  .refine(ruleMatchesLedgers);

// RTDB drops empty objects and arrays, so every collection is optional here.
const FirebaseReconciliationResultSchema = z.object({
  cashBalances: tierAmountsSchema,
  // Absent on months saved before the gap was stored.
  cashGap: z.number().optional(),
  grossInvestmentTarget: z.number(),
  holdingAllocations: amountsSchema.optional(),
  investmentMargin: z.number(),
  ledgerCash: z.number(),
  recommendedInvestment: z.number(),
  tierTargets: tierAmountsSchema,
  tierTransfers: z.array(tierTransferSchema).optional(),
  // Absent on months saved before it was stored; one that can't be read is
  // dropped rather than losing the whole month.
  trade: tradeSchema.optional().catch(undefined),
  unallocatedCash: z.number(),
});

// Either balance is absent while the month is only partly entered.
const cardBalancesSchema = z.object({
  statementBalance: z.number().optional(),
  totalBalance: z.number().optional(),
});

const FirebaseReconciliationSchema = z.object({
  accountBalances: amountsSchema.optional(),
  alreadyInvestedThisMonth: z.number(),
  cardBalances: z.record(z.string(), cardBalancesSchema).optional(),
  expenseAmounts: amountsSchema.optional(),
  holdingBalances: amountsSchema.optional(),
  result: FirebaseReconciliationResultSchema.optional(),
  savedAt: z.iso.datetime(),
});

export type FirebaseReconciliation = z.infer<
  typeof FirebaseReconciliationSchema
>;
type FirebaseReconciliationResult = z.infer<
  typeof FirebaseReconciliationResultSchema
>;

/** A credit card's balances for a month; money owed is positive. */
export type CardBalances = z.infer<typeof cardBalancesSchema>;

export interface Reconciliation {
  /** Entered cash-account balances, keyed by `ReconciliationAccount` id. */
  accountBalances: Record<string, number>;
  alreadyInvestedThisMonth: number;
  /** Entered card balances, keyed by `CreditCard` id. */
  cardBalances: Record<string, CardBalances>;
  /**
   * Entered expense amounts, and the amounts used for fixed expenses, keyed by
   * `ReconciliationExpense` id.
   */
  expenseAmounts: Record<string, number>;
  /** Entered holding balances, keyed by `InvestmentAccount` id. */
  holdingBalances: Record<string, number>;
  /** `YYYY-MM` */
  month: string;
  /** Absent when the entries were incomplete at save time. */
  result?: ReconciliationResult;
  savedAt: Date;
}

// The Admin SDK refuses to write an undefined value.
function tradeToFirebase({
  ledgerTarget,
  ...figures
}: TradeBreakdown): FirebaseReconciliationResult["trade"] {
  return {
    ...figures,
    ...(ledgerTarget !== undefined ? { ledgerTarget } : {}),
  };
}

function resultToFirebase(
  result: ReconciliationResult,
): FirebaseReconciliationResult {
  return {
    cashBalances: result.cashBalances,
    cashGap: result.cashGap,
    grossInvestmentTarget: result.grossInvestmentTarget,
    holdingAllocations: Object.fromEntries(
      result.holdingAllocations.map((a) => [a.accountId, a.allocatedAmount]),
    ),
    investmentMargin: result.investmentMargin,
    ledgerCash: result.ledgerCash,
    recommendedInvestment: result.recommendedInvestment,
    tierTargets: result.tierTargets,
    tierTransfers: result.tierTransfers,
    ...(result.trade !== undefined
      ? { trade: tradeToFirebase(result.trade) }
      : {}),
    unallocatedCash: result.unallocatedCash,
  };
}

function firebaseToResult(
  result: FirebaseReconciliationResult,
): ReconciliationResult {
  const saved = {
    cashBalances: result.cashBalances,
    grossInvestmentTarget: result.grossInvestmentTarget,
    holdingAllocations: Object.entries(result.holdingAllocations ?? {}).map(
      ([accountId, allocatedAmount]) => ({ accountId, allocatedAmount }),
    ),
    investmentMargin: result.investmentMargin,
    ledgerCash: result.ledgerCash,
    recommendedInvestment: result.recommendedInvestment,
    tierTargets: result.tierTargets,
    tierTransfers: result.tierTransfers ?? [],
    ...(result.trade !== undefined ? { trade: result.trade } : {}),
    unallocatedCash: result.unallocatedCash,
  };
  return result.cashGap === undefined
    ? withCashGap(saved)
    : { ...saved, cashGap: result.cashGap };
}

export function reconciliationToFirebase(
  reconciliation: Omit<Reconciliation, "month">,
): FirebaseReconciliation {
  return {
    accountBalances: reconciliation.accountBalances,
    alreadyInvestedThisMonth: reconciliation.alreadyInvestedThisMonth,
    cardBalances: reconciliation.cardBalances,
    expenseAmounts: reconciliation.expenseAmounts,
    holdingBalances: reconciliation.holdingBalances,
    ...(reconciliation.result !== undefined
      ? { result: resultToFirebase(reconciliation.result) }
      : {}),
    savedAt: formatIsoTimestamp(reconciliation.savedAt),
  };
}

export function firebaseToReconciliation(
  month: string,
  data: unknown,
): Reconciliation {
  const parsed = FirebaseReconciliationSchema.parse(data);
  return {
    accountBalances: parsed.accountBalances ?? {},
    alreadyInvestedThisMonth: parsed.alreadyInvestedThisMonth,
    cardBalances: parsed.cardBalances ?? {},
    expenseAmounts: parsed.expenseAmounts ?? {},
    holdingBalances: parsed.holdingBalances ?? {},
    month,
    ...(parsed.result !== undefined
      ? { result: firebaseToResult(parsed.result) }
      : {}),
    savedAt: parseIsoTimestamp(parsed.savedAt),
  };
}
