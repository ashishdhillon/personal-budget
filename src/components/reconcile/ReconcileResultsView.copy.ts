import { HOLDING_SPLIT_COPY } from "@/components/investments/copy";
import { Posture } from "@/lib/firebase/schema/investments";

export const RECONCILE_RESULTS_VIEW_COPY = {
  allocationsHeading: "Buy by holding",
  current: "Current",
  deletedHolding: HOLDING_SPLIT_COPY.deletedHolding,
  gap: "Gap",
  gapHint: "The gap is how much more cash it would take to meet these targets.",
  grossInvestmentTarget: "Ledger investment target",
  heading: "Recommendation",
  investmentMargin: "Investment margin",
  ledgerCash: "Ledger cash",
  longTerm: "Long-term",
  posture: "Posture",
  postureLabels: {
    [Posture.Aggressive]: "Aggressive",
    [Posture.Balanced]: "Balanced",
    [Posture.Conservative]: "Conservative",
  },
  reserve: "Reserve",
  shortTerm: "Short-term",
  target: "Target",
  tier: "Tier",
  tierTargetsHeading: "Cash tiers",
  toInvest: "To invest",
  toSell: "To sell",
  transfersHeading: "Transfers",
  unallocatedCash: "Unallocated cash",
} as const;
