import { z } from "zod";

import { formatIsoTimestamp, parseIsoTimestamp } from "@/lib/dates";
import { Posture } from "@/lib/firebase/schema/investments";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import { TRADE_RULES } from "@/lib/reconciliation/posture-recommendation";
import type {
  ReconciliationOutcome,
  ReconciliationResult,
} from "@/lib/reconciliation/reconciliation-types";

/*
 * A month kept as fixed history: `users/{uid}/reconciliations/{YYYY-MM}/closed`,
 * written once by the server when the month has ended in every timezone and
 * never recomputed (`closeEndedMonths`). It holds everything the closed month
 * shows, so later changes to the setup never rewrite it: each row's name and
 * the value it counted at, and the engine's outcome at close.
 *
 * Lists are stored as RTDB arrays (an empty one reads back absent) and every
 * optional field may be absent, so the shape can grow without a migration.
 */

const listOf = <T extends z.ZodType>(item: T) => z.array(item).default([]);

const tierAmountsSchema = z.object({
  longTerm: z.number(),
  reserve: z.number(),
  shortTerm: z.number(),
});

const tierSchema = z.enum(ReconciliationAccountTier);

const resultSchema = z.object({
  cashBalances: tierAmountsSchema,
  cashGap: z.number(),
  grossInvestmentTarget: z.number(),
  holdingAllocations: listOf(
    z.object({ accountId: z.string(), allocatedAmount: z.number() }),
  ),
  investmentMargin: z.number(),
  ledgerCash: z.number(),
  recommendedInvestment: z.number(),
  tierTargets: tierAmountsSchema,
  tierTransfers: listOf(
    z.object({ amount: z.number(), from: tierSchema, to: tierSchema }),
  ),
  trade: z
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
    .optional(),
  unallocatedCash: z.number(),
});

const outcomeSchema = z.object({
  completeness: z.object({
    isComplete: z.boolean(),
    missingAccountIds: listOf(z.string()),
  }),
  estimatedExpenseIds: listOf(z.string()),
  holdingsNeeded: z.boolean(),
  missingCardIds: listOf(z.string()),
  missingHoldingIds: listOf(z.string()),
  result: resultSchema.optional(),
});

const rowSchema = { id: z.string(), name: z.string() };

const FirebaseClosedMonthSchema = z.object({
  accounts: listOf(z.object({ ...rowSchema, balance: z.number().optional() })),
  alreadyInvested: z.number().optional(),
  cards: listOf(
    z.object({
      ...rowSchema,
      statementBalance: z.number().optional(),
      totalBalance: z.number().optional(),
    }),
  ),
  closedAt: z.iso.datetime(),
  expenses: listOf(
    z.object({
      ...rowSchema,
      amount: z.number(),
      estimated: z.literal(true).optional(),
    }),
  ),
  holdings: listOf(z.object({ ...rowSchema, balance: z.number().optional() })),
  outcome: outcomeSchema,
  posture: z.enum(Posture),
});

type FirebaseClosedMonth = z.input<typeof FirebaseClosedMonthSchema>;

/** A row of a closed month, with the name it had when the month closed. */
export interface ClosedMonthRow {
  id: string;
  name: string;
}

/** A cash account or holding of a closed month; balance absent if not entered. */
export interface ClosedMonthBalanceRow extends ClosedMonthRow {
  balance?: number;
}

export interface ClosedMonthCardRow extends ClosedMonthRow {
  statementBalance?: number;
  totalBalance?: number;
}

/** A bill the month counted toward a target, and the amount it counted at. */
export interface ClosedMonthExpenseRow extends ClosedMonthRow {
  amount: number;
  /** No amount was entered, so the expected amount was used. */
  estimated: boolean;
}

export interface ClosedMonth {
  /** The cash accounts the month listed. */
  accounts: ClosedMonthBalanceRow[];
  alreadyInvested: number;
  cards: ClosedMonthCardRow[];
  closedAt: Date;
  expenses: ClosedMonthExpenseRow[];
  holdings: ClosedMonthBalanceRow[];
  outcome: ReconciliationOutcome;
  /** The posture the outcome was worked out under. */
  posture: Posture;
}

export function firebaseToClosedMonth(data: unknown): ClosedMonth {
  const parsed = FirebaseClosedMonthSchema.parse(data);
  return {
    accounts: parsed.accounts,
    alreadyInvested: parsed.alreadyInvested ?? 0,
    cards: parsed.cards,
    closedAt: parseIsoTimestamp(parsed.closedAt),
    expenses: parsed.expenses.map(({ estimated, ...row }) => ({
      ...row,
      estimated: estimated === true,
    })),
    holdings: parsed.holdings,
    outcome: { ...parsed.outcome, result: parsed.outcome.result },
    posture: parsed.posture,
  };
}

// RTDB refuses `undefined`, so each optional field is written only when set.
function definedOnly<T extends object>(value: T): T {
  return Object.fromEntries(
    Object.entries(value).filter(([, v]) => v !== undefined),
  ) as T;
}

function resultToFirebase(result: ReconciliationResult) {
  return definedOnly({
    ...result,
    trade: result.trade === undefined ? undefined : definedOnly(result.trade),
  });
}

export function closedMonthToFirebase(
  closed: ClosedMonth,
): FirebaseClosedMonth {
  const { outcome } = closed;
  return {
    accounts: closed.accounts.map(definedOnly),
    alreadyInvested: closed.alreadyInvested,
    cards: closed.cards.map(definedOnly),
    closedAt: formatIsoTimestamp(closed.closedAt),
    expenses: closed.expenses.map(({ estimated, ...row }) => ({
      ...row,
      ...(estimated ? { estimated: true as const } : {}),
    })),
    holdings: closed.holdings.map(definedOnly),
    outcome: definedOnly({
      ...outcome,
      result:
        outcome.result === undefined
          ? undefined
          : resultToFirebase(outcome.result),
    }),
    posture: closed.posture,
  };
}
