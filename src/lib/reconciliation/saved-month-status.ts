import type { ReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";
import type { Reconciliation } from "@/lib/firebase/schema/reconciliations";
import {
  fixedAmountsChanged,
  withFixedAmounts,
  withoutFixedAmounts,
} from "@/lib/reconciliation/fixed-expenses";
import type { ReconciliationResult } from "@/lib/reconciliation/reconciliation-types";
import {
  entriesMatchSaved,
  hasEntries,
  type ReconciliationEntryValues,
  sameResult,
} from "@/lib/reconciliation/save-reconciliation";

/**
 * Why a saved result shown isn't what today's setup gives, and what can be done
 * about it: nothing, save the month again, or enter the values it now needs.
 */
export type SavedResultDifference = "canUpdate" | "differs" | "needsValues";

/**
 * Whether the entered values are the saved ones, or blank if there are none. A
 * fixed expense's amount isn't entered on /reconcile, so it never counts.
 */
function enteredValuesMatch(
  entries: ReconciliationEntryValues,
  saved: Reconciliation | undefined,
  expenses: ReconciliationExpense[],
): boolean {
  const enteredValues = {
    ...entries,
    expenseAmounts: withoutFixedAmounts(entries.expenseAmounts, expenses),
  };
  return saved === undefined
    ? !hasEntries(enteredValues)
    : entriesMatchSaved(enteredValues, {
        ...saved,
        expenseAmounts: withoutFixedAmounts(saved.expenseAmounts, expenses),
      });
}

export interface SavedMonthStatusOptions {
  currentMonth: string;
  entries: ReconciliationEntryValues;
  expenses: ReconciliationExpense[];
  /** Everything shown is up to date. */
  figuresAreCurrent: boolean;
  month: string;
  /** The result from today's setup; absent while values are missing. */
  result: ReconciliationResult | undefined;
  /** Absent if the month was never saved. */
  saved: Reconciliation | undefined;
}

/**
 * How the values on /reconcile compare with the month's saved ones: what to
 * show, and whether there is anything to save.
 */
export function savedMonthStatus({
  currentMonth,
  entries,
  expenses,
  figuresAreCurrent,
  month,
  result,
  saved,
}: SavedMonthStatusOptions) {
  const isCurrentMonth = month === currentMonth;
  const valuesMatch = enteredValuesMatch(entries, saved, expenses);
  // A saved month is a record of that month: while its entries are unchanged,
  // show the result it was saved with, even if today's setup would give a
  // different one.
  const entriesUnchanged = saved !== undefined && valuesMatch;
  const savedResult = entriesUnchanged ? saved.result : undefined;
  // Fixed expenses show the amounts the month was saved with, unless the result
  // shown was worked out from today's.
  const showsSavedAmounts =
    month < currentMonth ||
    (entriesUnchanged && (savedResult !== undefined || result === undefined));
  // A month saved before its trade breakdown was kept has none to compare.
  const comparableResult =
    result && savedResult?.trade === undefined
      ? { ...result, trade: undefined }
      : result;
  // The current month can still be updated to today's setup. Past months stay
  // as saved unless an entry is edited.
  const savedResultDifference: SavedResultDifference | undefined =
    savedResult === undefined || sameResult(comparableResult, savedResult)
      ? undefined
      : !isCurrentMonth
        ? "differs"
        : result === undefined
          ? "needsValues"
          : "canUpdate";
  // Fixed amounts can change without changing the result, as when a bill is
  // split in two, or before the month has one.
  const canUpdateFixedAmounts =
    isCurrentMonth &&
    entriesUnchanged &&
    (result !== undefined || saved.result === undefined) &&
    fixedAmountsChanged(saved.expenseAmounts, expenses);
  return {
    // With no entry edited, only offer to save once everything shown is
    // current. Otherwise a click could replace newer values with these.
    canUpdateResult:
      (savedResultDifference === "canUpdate" || canUpdateFixedAmounts) &&
      figuresAreCurrent,
    /** The amounts to show, fixed expenses included. */
    expenseAmounts: withFixedAmounts(
      entries.expenseAmounts,
      expenses,
      showsSavedAmounts ? saved?.expenseAmounts : undefined,
    ),
    hasUnsavedChanges: !valuesMatch,
    // A month saved without a result has no figure to protect: once one can be
    // computed, offer to store it.
    resultNowAvailable:
      entriesUnchanged &&
      saved.result === undefined &&
      result !== undefined &&
      figuresAreCurrent,
    /** The saved result, while the entries are the ones it was saved with. */
    savedResult,
    savedResultDifference,
  };
}
