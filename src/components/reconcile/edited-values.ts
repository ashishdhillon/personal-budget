import { RECONCILE_INVESTMENT_INPUTS_VIEW_COPY } from "@/components/reconcile/ReconcileInvestmentInputsView.copy";
import { RECONCILE_SAVED_ELSEWHERE_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileSavedElsewhereView.copy";
import type { ReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";
import type { Reconciliation } from "@/lib/firebase/schema/reconciliations";
import { hasFixedAmount } from "@/lib/reconciliation/fixed-expenses";
import type { ReconciliationEntryValues } from "@/lib/reconciliation/save-reconciliation";

/** A value that differs from the saved one; an amount is absent while blank. */
export interface EditedValue {
  entered: number | undefined;
  id: string;
  label: string;
  saved: number | undefined;
}

interface Named {
  id: string;
  name: string;
}

export interface EditedValuesOptions {
  accounts: Named[];
  cards: Named[];
  /** The values keeping the user's edits would give. */
  entries: ReconciliationEntryValues;
  expenses: ReconciliationExpense[];
  holdings: Named[];
  saved: Reconciliation | undefined;
}

type Copy = ReconciliationEntryValues | undefined;

/** The values in `entries` that differ from the ones in `saved`. */
export function editedValues({
  accounts,
  cards,
  entries,
  expenses,
  holdings,
  saved,
}: EditedValuesOptions): EditedValue[] {
  const enteredExpenses = expenses.filter(
    (expense) =>
      expense.type !== ReconciliationExpenseType.NotSetAside &&
      !hasFixedAmount(expense),
  );
  const fields: {
    id: string;
    label: string;
    read: (copy: Copy) => number | undefined;
  }[] = [
    ...accounts.map(({ id, name }) => ({
      id: `account-${id}`,
      label: name,
      read: (copy: Copy) => copy?.accountBalances[id],
    })),
    ...enteredExpenses.map(({ id, name }) => ({
      id: `expense-${id}`,
      label: name,
      read: (copy: Copy) => copy?.expenseAmounts[id],
    })),
    ...cards.flatMap(({ id, name }) => [
      {
        id: `card-statement-${id}`,
        label: COPY.statementBalance(name),
        read: (copy: Copy) => copy?.cardBalances[id]?.statementBalance,
      },
      {
        id: `card-total-${id}`,
        label: COPY.totalBalance(name),
        read: (copy: Copy) => copy?.cardBalances[id]?.totalBalance,
      },
    ]),
    ...holdings.map(({ id, name }) => ({
      id: `holding-${id}`,
      label: name,
      read: (copy: Copy) => copy?.holdingBalances[id],
    })),
    {
      id: "already-invested",
      label: RECONCILE_INVESTMENT_INPUTS_VIEW_COPY.alreadyInvestedLabel,
      read: (copy: Copy) => copy?.alreadyInvestedThisMonth ?? 0,
    },
  ];
  return fields
    .map(({ id, label, read }) => ({
      entered: read(entries),
      id,
      label,
      saved: read(saved),
    }))
    .filter((value) => value.entered !== value.saved);
}
