import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";

const TIER_LABELS = {
  [ReconciliationAccountTier.Investment]: "Investment",
  [ReconciliationAccountTier.LongTerm]: "Long-term",
  [ReconciliationAccountTier.Reserve]: "Reserve",
  [ReconciliationAccountTier.ShortTerm]: "Short-term",
} as const;

export const ACCOUNTS_PAGE_COPY = {
  accountDetail: (tierLabel: string, targetFloat: string | undefined) =>
    targetFloat === undefined ? tierLabel : `${tierLabel} · ${targetFloat}`,
  accountsLabel: "Accounts",
  accountsSublabel: (
    typeCounts: { count: number; tier: ReconciliationAccountTier }[],
  ) =>
    typeCounts
      .map(({ count, tier }) => `${String(count)} ${TIER_LABELS[tier]}`)
      .join(" · "),
  addAccountButton: "+ Add account",
  configuredCount: (n: number) => `${String(n)} configured`,
  deleteAriaLabel: (name: string) => `Delete ${name}`,
  deleteButton: "Delete",
  editAriaLabel: (name: string) => `Edit ${name}`,
  editButton: "Edit",
  emptyStateBody:
    "Organize your money across four tiers: Short-term (checking), Reserve (savings), Long-term (money market), and Investment (brokerage / retirement). Add your first account to get started.",
  emptyStateHeading: "No accounts yet",
  headerAddButton: "+",
  loadError: "Couldn't load your accounts. Refresh the page to try again.",
  loading: "Loading accounts…",
  setupSectionHeading: "SETUP",
  tierLabels: TIER_LABELS,
  title: "Accounts",
} as const;

export const CREATE_ACCOUNT_DIALOG_COPY = {
  cancelButton: "Cancel",
  nameLabel: "Name",
  namePlaceholder: "e.g. Chase Checking",
  nameRequiredError: "Name is required.",
  submitButton: "Add Account",
  submitError: "Failed to add account. Please try again.",
  targetFloatInvalidError: "Target float must be a positive number.",
  targetFloatLabel: "Target Float",
  targetFloatPlaceholder: "e.g. 2000",
  targetFloatRequiredError: "Target float is required.",
  title: "New Account",
  typeLabel: "Account Type",
  typePlaceholder: "Select a type…",
  typeRequiredError: "Account type is required.",
  typeOptions: {
    investment: "Investment (e.g. brokerage, 401k)",
    "long-term": "Long-term (e.g. money market)",
    reserve: "Reserve (e.g. savings)",
    "short-term": "Short-term (e.g. checking)",
  },
} as const;
