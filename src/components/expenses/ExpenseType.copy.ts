import { ACCOUNTS_PAGE_COPY } from "@/components/accounts/copy";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";

const { tierLabels } = ACCOUNTS_PAGE_COPY;

/** The wording for expense types, shared by every view that shows one. */
export const EXPENSE_TYPE_COPY = {
  fieldLabel: "Where should this money be kept?",
  hints: {
    [ReconciliationExpenseType.NotSetAside]:
      "Already covered elsewhere, e.g. billed to a card whose statement you're tracking",
    [ReconciliationExpenseType.RunningBalance]:
      "Set aside in savings for later, e.g. card charges that aren't on a statement yet",
    [ReconciliationExpenseType.StatementBalance]:
      "Ready to pay from checking, e.g. rent, utilities, your card's statement balance",
  },
  /** Money kept in a tier is named after that account type. */
  labels: {
    [ReconciliationExpenseType.NotSetAside]: "Don't set aside",
    [ReconciliationExpenseType.RunningBalance]:
      tierLabels[ReconciliationAccountTier.Reserve],
    [ReconciliationExpenseType.StatementBalance]:
      tierLabels[ReconciliationAccountTier.ShortTerm],
  },
} as const;
