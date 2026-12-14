import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";

export const RECONCILE_TIER_TRANSFERS_VIEW_COPY = {
  emptyState: {
    buy: "No transfers needed: all tiers are at their targets once you've invested.",
    none: "No transfers needed: all tiers are at their targets.",
    sell: "No transfers needed: all tiers are at their targets once you've sold.",
  },
  nothingToMove: {
    buy: "Nothing to move: once you've invested, no tier has cash to spare.",
    none: "Nothing to move: no tier has cash to spare.",
    sell: "Nothing to move: even once you've sold, no tier has cash to spare.",
  },
  tierLabel: {
    [ReconciliationAccountTier.Investment]: "Investment",
    [ReconciliationAccountTier.LongTerm]: "Long-term",
    [ReconciliationAccountTier.Reserve]: "Reserve",
    [ReconciliationAccountTier.ShortTerm]: "Short-term",
  } as Record<ReconciliationAccountTier, string>,
  transferArrow: "→",
} as const;
