import { z } from "zod";

import { Posture } from "@/lib/firebase/schema/investments";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import type {
  CardBalances,
  Reconciliation,
} from "@/lib/firebase/schema/reconciliations";
import {
  ruleMatchesLedgers,
  TRADE_RULES,
} from "@/lib/reconciliation/posture-recommendation";
import type {
  ReconciliationInputs,
  ReconciliationResult,
} from "@/lib/reconciliation/reconciliation-types";
import { toCents } from "@/lib/reconciliation/to-cents";

/**
 * Input contract for saving a month's reconciliation through the HTTP
 * endpoint. The month comes from the path, and the save time is set
 * server-side. The result is computed by the caller for now; #673 moves that
 * computation to the server.
 */

// An id is used as an RTDB key, so it must be a legal single path segment.
const idSchema = z
  .string()
  .min(1)
  .regex(/^[^.$#[\]/]+$/, "id must be a valid RTDB key");

const amountsSchema = z.record(idSchema, z.number());

const cardBalancesSchema = z.record(
  idSchema,
  z.object({
    statementBalance: z.number().optional(),
    totalBalance: z.number().optional(),
  }),
);

const tierAmountsSchema = z.object({
  longTerm: z.number(),
  reserve: z.number(),
  shortTerm: z.number(),
});

const resultSchema = z.object({
  cashBalances: tierAmountsSchema,
  cashGap: z.number().nonnegative(),
  grossInvestmentTarget: z.number(),
  holdingAllocations: z.array(
    z.object({ accountId: idSchema, allocatedAmount: z.number() }),
  ),
  investmentMargin: z.number(),
  ledgerCash: z.number(),
  recommendedInvestment: z.number(),
  tierTargets: tierAmountsSchema,
  tierTransfers: z.array(
    z.object({
      amount: z.number(),
      from: z.enum(ReconciliationAccountTier),
      to: z.enum(ReconciliationAccountTier),
    }),
  ),
  trade: z
    .object({
      ahead: z.number().nonnegative(),
      alreadyInvestedThisMonth: z.number().nonnegative(),
      amount: z.number(),
      cashGap: z.number().nonnegative(),
      ledgerTarget: z.number().optional(),
      margin: z.number(),
      posture: z.enum(Posture),
      rule: z.enum(TRADE_RULES),
    })
    .refine(ruleMatchesLedgers)
    .optional(),
  unallocatedCash: z.number(),
});

export const saveReconciliationSchema = z.object({
  accountBalances: amountsSchema,
  alreadyInvestedThisMonth: z.number().nonnegative(),
  cardBalances: cardBalancesSchema.default({}),
  expenseAmounts: amountsSchema,
  holdingBalances: amountsSchema,
  result: resultSchema.optional(),
});

export type SaveReconciliationInput = z.infer<typeof saveReconciliationSchema>;

/**
 * The body of a save request: the input, and the `savedAt` of the copy it was
 * edited from, `null` if the month had never been saved. The save is refused if
 * the month has been saved again since.
 */
export const saveReconciliationRequestSchema = saveReconciliationSchema.extend({
  replacesSavedAt: z.iso.datetime().nullable(),
});

/** The values entered on /reconcile, as the engine takes them. */
export type ReconciliationEntryValues = Pick<
  ReconciliationInputs,
  | "accountBalances"
  | "alreadyInvestedThisMonth"
  | "cardBalances"
  | "expenseAmounts"
  | "holdingBalances"
>;

function enteredAmounts(
  amounts: Record<string, number | undefined>,
): Record<string, number> {
  return Object.fromEntries(
    Object.entries(amounts).filter(
      (entry): entry is [string, number] => entry[1] !== undefined,
    ),
  );
}

function enteredCardBalances(
  cardBalances: Record<string, CardBalances | undefined>,
): Record<string, CardBalances> {
  return Object.fromEntries(
    Object.entries(cardBalances)
      .map(([id, balances]) => [id, enteredAmounts({ ...balances })] as const)
      .filter(([, balances]) => Object.keys(balances).length > 0),
  );
}

/** The save payload for the entries; blank values are left out. */
export function toSaveReconciliationInput(
  entries: ReconciliationEntryValues,
  result: ReconciliationResult | undefined,
): SaveReconciliationInput {
  return {
    accountBalances: enteredAmounts(entries.accountBalances),
    alreadyInvestedThisMonth: entries.alreadyInvestedThisMonth,
    cardBalances: enteredCardBalances(entries.cardBalances),
    expenseAmounts: enteredAmounts(entries.expenseAmounts),
    holdingBalances: enteredAmounts(entries.holdingBalances),
    ...(result !== undefined ? { result } : {}),
  };
}

/** Whether any value has been entered, so there is something to save. */
export function hasEntries(entries: ReconciliationEntryValues): boolean {
  const input = toSaveReconciliationInput(entries, undefined);
  return (
    input.alreadyInvestedThisMonth !== 0 ||
    Object.keys(input.accountBalances).length > 0 ||
    Object.keys(input.cardBalances).length > 0 ||
    Object.keys(input.expenseAmounts).length > 0 ||
    Object.keys(input.holdingBalances).length > 0
  );
}

function sameAmounts(
  a: Record<string, number>,
  b: Record<string, number>,
): boolean {
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length && keys.every((k) => a[k] === b[k])
  );
}

// JSON with object keys sorted, so equal values compare equal however built.
function canonicalJson(
  value: unknown,
  convertNumber = (amount: number) => amount,
): string {
  return JSON.stringify(value, (_key, v: unknown) =>
    typeof v === "number"
      ? convertNumber(v)
      : v !== null && typeof v === "object" && !Array.isArray(v)
        ? Object.fromEntries(
            Object.entries(v).sort(([a], [b]) => a.localeCompare(b)),
          )
        : v,
  );
}

/**
 * Whether two results are equal to the cent, however their keys and holdings
 * are ordered. A holding with nothing to buy counts the same as no holding.
 */
export function sameResult(
  a: ReconciliationResult | undefined,
  b: ReconciliationResult | undefined,
): boolean {
  const byHolding = (result: ReconciliationResult | undefined) =>
    result && {
      ...result,
      holdingAllocations: result.holdingAllocations
        .filter(({ allocatedAmount }) => toCents(allocatedAmount) !== 0)
        .sort((x, y) => x.accountId.localeCompare(y.accountId)),
    };
  return (
    canonicalJson(byHolding(a), toCents) ===
    canonicalJson(byHolding(b), toCents)
  );
}

/**
 * Whether the entries are the ones the month was saved with. Only the entries
 * count: a saved month is a record of that month, so a result that would
 * differ today, because the setup has changed since, doesn't make it unsaved.
 */
export function entriesMatchSaved(
  entries: ReconciliationEntryValues,
  saved: Pick<Reconciliation, keyof ReconciliationEntryValues>,
): boolean {
  const input = toSaveReconciliationInput(entries, undefined);
  return (
    input.alreadyInvestedThisMonth === saved.alreadyInvestedThisMonth &&
    sameAmounts(input.accountBalances, saved.accountBalances) &&
    canonicalJson(input.cardBalances) === canonicalJson(saved.cardBalances) &&
    sameAmounts(input.expenseAmounts, saved.expenseAmounts) &&
    sameAmounts(input.holdingBalances, saved.holdingBalances)
  );
}
