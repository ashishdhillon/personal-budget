import type { Reconciliation } from "@/lib/firebase/schema/reconciliations";
import type { ReconciliationEntryValues } from "@/lib/reconciliation/save-reconciliation";

type Amounts = Record<string, number | undefined>;
type Grouped = Record<string, Amounts | undefined>;

/**
 * The amounts in `saved`, with every edit made to `entries` since `startedFrom`.
 * An amount that was cleared stays blank. Without `startedFrom`, every amount in
 * `entries` counts as an edit; one never filled in isn't there, so it doesn't.
 */
export function keepAmountEdits(
  entries: Amounts,
  startedFrom: Amounts | undefined,
  saved: Amounts = {},
): Amounts {
  const edits = Object.entries(entries).filter(
    ([id, amount]) => startedFrom === undefined || amount !== startedFrom[id],
  );
  return { ...saved, ...Object.fromEntries(edits) };
}

/** `keepAmountEdits` for amounts grouped by id, such as a card's balances. */
function keepGroupedAmountEdits(
  entries: Grouped,
  startedFrom: Grouped | undefined,
  saved: Grouped = {},
): Record<string, Amounts> {
  const ids = new Set([...Object.keys(entries), ...Object.keys(saved)]);
  return Object.fromEntries(
    [...ids].map((id) => [
      id,
      keepAmountEdits(
        entries[id] ?? {},
        startedFrom && (startedFrom[id] ?? {}),
        saved[id],
      ),
    ]),
  );
}

/**
 * The values in the inputs on /reconcile. One never filled in is left out, and
 * one the user cleared is `undefined`.
 */
export type EnteredValues = Omit<
  ReconciliationEntryValues,
  "alreadyInvestedThisMonth"
> & { alreadyInvested: { amount?: number | undefined } };

/** The values a saved month starts with; blank if it was never saved. */
export function savedValues(saved: Reconciliation | undefined): EnteredValues {
  return {
    accountBalances: saved?.accountBalances ?? {},
    alreadyInvested:
      saved === undefined ? {} : { amount: saved.alreadyInvestedThisMonth },
    cardBalances: saved?.cardBalances ?? {},
    expenseAmounts: saved?.expenseAmounts ?? {},
    holdingBalances: saved?.holdingBalances ?? {},
  };
}

export interface UnconfirmedSave {
  /** Expenses it took the amounts of from the expenses, not from the inputs. */
  fixedExpenseIds: string[];
}

export interface KeepEditsOptions {
  entered: EnteredValues;
  saved: Reconciliation | undefined;
  /** The saved copy the values were loaded from, if there was one. */
  startedFrom: Reconciliation | undefined;
  /** Set when a save since then failed but may still have been stored. */
  unconfirmedSave: UnconfirmedSave | undefined;
}

/**
 * The newer `saved` values, with the user's edits kept.
 *
 * While a save is unconfirmed, `saved` can hold a value the user has since
 * changed back, which wouldn't look like an edit. So every value in the inputs
 * then counts as one, except a fixed expense's, which the user didn't enter.
 */
export function keepEdits({
  entered,
  saved,
  startedFrom,
  unconfirmedSave,
}: KeepEditsOptions): EnteredValues {
  const base =
    unconfirmedSave === undefined ? savedValues(startedFrom) : undefined;
  const wasNotEntered = (id: string, amount: number | undefined) =>
    unconfirmedSave?.fixedExpenseIds.includes(id) === true &&
    amount === startedFrom?.expenseAmounts[id];
  const newer = savedValues(saved);
  const { amount: invested } = entered.alreadyInvested;
  // A saved month stores a blank one as 0, so the two only differ without one.
  const changedInvested =
    startedFrom === undefined
      ? invested !== undefined
      : (invested ?? 0) !== startedFrom.alreadyInvestedThisMonth;
  const isInvestedEdited =
    base === undefined ? "amount" in entered.alreadyInvested : changedInvested;
  return {
    accountBalances: keepAmountEdits(
      entered.accountBalances,
      base?.accountBalances,
      newer.accountBalances,
    ),
    alreadyInvested: isInvestedEdited
      ? entered.alreadyInvested
      : newer.alreadyInvested,
    cardBalances: keepGroupedAmountEdits(
      entered.cardBalances,
      base?.cardBalances,
      newer.cardBalances,
    ),
    expenseAmounts: keepAmountEdits(
      Object.fromEntries(
        Object.entries(entered.expenseAmounts).filter(
          ([id, amount]) => !wasNotEntered(id, amount),
        ),
      ),
      base?.expenseAmounts,
      newer.expenseAmounts,
    ),
    holdingBalances: keepAmountEdits(
      entered.holdingBalances,
      base?.holdingBalances,
      newer.holdingBalances,
    ),
  };
}

/** The values as the engine takes them, where a blank investment is zero. */
export function toEntryValues({
  alreadyInvested,
  ...amounts
}: EnteredValues): ReconciliationEntryValues {
  return { ...amounts, alreadyInvestedThisMonth: alreadyInvested.amount ?? 0 };
}
