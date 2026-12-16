import { HOLDING_SPLIT_COPY } from "@/components/investments/copy";
import { Posture } from "@/lib/firebase/schema/investments";

export const RECONCILE_RESULTS_VIEW_COPY = {
  allocationsHeading: "Buy by holding",
  buyHint: {
    afterTransfers: (amount: string) =>
      `The ${amount} to invest comes out of Long-term cash, so make the transfers below first. The targets are for after you invest it.`,
    covered: (amount: string) =>
      `The ${amount} to invest comes out of Long-term cash. The targets are for after you invest it.`,
    short: (amount: string) =>
      `The ${amount} to invest comes out of Long-term cash, but there won't be enough there to cover it. The targets are for after you invest it.`,
    shortAfterTransfers: (amount: string) =>
      `The ${amount} to invest comes out of Long-term cash, but there won't be enough there to cover it, even after the transfers below. The targets are for after you invest it.`,
  },
  current: "Current",
  deletedHolding: HOLDING_SPLIT_COPY.deletedHolding,
  estimatedBills: (count: number) =>
    `Includes ${String(count)} estimated ${count === 1 ? "bill" : "bills"}`,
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
  sellHint: {
    beforeTransfers: (amount: string) =>
      `The ${amount} you sell goes into Long-term cash, so sell it before you make the transfers below. The targets are for after you sell it.`,
    inAnyOrder: (amount: string) =>
      `The ${amount} you sell goes into Long-term cash. The targets are for after you sell it.`,
  },
  shortTerm: "Short-term",
  target: "Target",
  tier: "Tier",
  tierTargetsHeading: "Cash tiers",
  toInvest: "To invest",
  toSell: "To sell",
  transfersHeading: "Transfers",
  unallocatedCash: "Unallocated cash",
} as const;
