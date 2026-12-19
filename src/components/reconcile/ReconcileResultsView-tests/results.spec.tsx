import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ReconcileResultsView } from "@/components/reconcile/ReconcileResultsView";
import { RECONCILE_RESULTS_VIEW_COPY } from "@/components/reconcile/ReconcileResultsView.copy";
import { RECONCILE_TIER_TRANSFERS_VIEW_COPY } from "@/components/reconcile/ReconcileTierTransfersView.copy";
import { Posture } from "@/lib/firebase/schema/investments";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import { currencyFormatter } from "@/lib/formatters";
import type { ReconciliationResult } from "@/lib/reconciliation/reconciliation-types";

afterEach(cleanup);

function makeResult(
  overrides: Partial<ReconciliationResult> = {},
): ReconciliationResult {
  return {
    cashBalances: { longTerm: 5000, reserve: 1000, shortTerm: 3000 },
    cashGap: 0,
    grossInvestmentTarget: 210,
    holdingAllocations: [],
    investmentMargin: 35,
    ledgerCash: 120,
    recommendedInvestment: 175,
    tierTargets: { longTerm: 4225, reserve: 2000, shortTerm: 2600 },
    tierTransfers: [],
    unallocatedCash: 4105,
    ...overrides,
  };
}

const holdings = [
  { id: "stocks", name: "Total market", targetPercent: 60 },
  { id: "bonds", name: "Bonds", targetPercent: 40 },
];

function figure(label: string): string {
  const term = screen.getByText(label);
  return term.parentElement?.querySelector("dd")?.textContent ?? "";
}

describe("ReconcileResultsView", () => {
  it("shows a positive recommendation as an amount to invest", () => {
    render(
      <ReconcileResultsView
        holdings={holdings}
        posture={Posture.Balanced}
        result={makeResult()}
      />,
    );
    expect(figure(RECONCILE_RESULTS_VIEW_COPY.toInvest)).toBe(
      currencyFormatter.format(175),
    );
  });

  it("shows a negative recommendation as an amount to sell", () => {
    render(
      <ReconcileResultsView
        holdings={holdings}
        posture={Posture.Balanced}
        result={makeResult({ recommendedInvestment: -80 })}
      />,
    );
    expect(figure(RECONCILE_RESULTS_VIEW_COPY.toSell)).toBe(
      currencyFormatter.format(80),
    );
  });

  it("says a buy comes out of Long-term cash", () => {
    render(
      <ReconcileResultsView
        holdings={holdings}
        posture={Posture.Balanced}
        result={makeResult()}
      />,
    );
    expect(
      screen.getByText(
        RECONCILE_RESULTS_VIEW_COPY.buyHint.covered(
          currencyFormatter.format(175),
        ),
      ),
    ).toBeDefined();
  });

  it("says to make the transfers that pay for a buy first", () => {
    render(
      <ReconcileResultsView
        holdings={holdings}
        posture={Posture.Balanced}
        result={makeResult({
          cashBalances: { longTerm: 100, reserve: 1000, shortTerm: 3000 },
          tierTransfers: [
            {
              amount: 75,
              from: ReconciliationAccountTier.ShortTerm,
              to: ReconciliationAccountTier.LongTerm,
            },
          ],
        })}
      />,
    );
    expect(
      screen.getByText(
        RECONCILE_RESULTS_VIEW_COPY.buyHint.afterTransfers(
          currencyFormatter.format(175),
        ),
      ),
    ).toBeDefined();
  });

  it("says when the cash for a buy isn't there", () => {
    render(
      <ReconcileResultsView
        holdings={holdings}
        posture={Posture.Balanced}
        result={makeResult({
          cashBalances: { longTerm: 100, reserve: 1000, shortTerm: 3000 },
        })}
      />,
    );
    expect(
      screen.getByText(
        RECONCILE_RESULTS_VIEW_COPY.buyHint.short(
          currencyFormatter.format(175),
        ),
      ),
    ).toBeDefined();
  });

  it("says a sale goes into Long-term cash", () => {
    render(
      <ReconcileResultsView
        holdings={holdings}
        posture={Posture.Balanced}
        result={makeResult({ recommendedInvestment: -80 })}
      />,
    );
    expect(
      screen.getByText(
        RECONCILE_RESULTS_VIEW_COPY.sellHint.inAnyOrder(
          currencyFormatter.format(80),
        ),
      ),
    ).toBeDefined();
  });

  it("says to sell before transfers that need the proceeds", () => {
    render(
      <ReconcileResultsView
        holdings={holdings}
        posture={Posture.Aggressive}
        result={makeResult({
          cashBalances: { longTerm: 100, reserve: 2000, shortTerm: 0 },
          recommendedInvestment: -500,
          tierTransfers: [
            {
              amount: 600,
              from: ReconciliationAccountTier.LongTerm,
              to: ReconciliationAccountTier.ShortTerm,
            },
          ],
        })}
      />,
    );
    expect(
      screen.getByText(
        RECONCILE_RESULTS_VIEW_COPY.sellHint.beforeTransfers(
          currencyFormatter.format(500),
        ),
      ),
    ).toBeDefined();
  });

  it.each([
    ["there is none", 0],
    ["it is under a cent", 1e-13],
  ])("doesn't mention a trade when %s", (_name, recommendedInvestment) => {
    render(
      <ReconcileResultsView
        holdings={holdings}
        posture={Posture.Balanced}
        result={makeResult({ recommendedInvestment })}
      />,
    );
    const zero = currencyFormatter.format(0);
    expect(
      [
        ...Object.values(RECONCILE_RESULTS_VIEW_COPY.buyHint),
        ...Object.values(RECONCILE_RESULTS_VIEW_COPY.sellHint),
      ].map((hint) => screen.queryByText(hint(zero))),
    ).toEqual([null, null, null, null, null, null]);
  });

  it.each([
    ["buy", 175],
    ["sell", -80],
    ["none", 0],
  ] as const)(
    "explains an empty transfer list when the trade is %s",
    (trade, recommendedInvestment) => {
      render(
        <ReconcileResultsView
          holdings={holdings}
          posture={Posture.Balanced}
          result={makeResult({ recommendedInvestment })}
        />,
      );
      expect(
        screen.getByText(RECONCILE_TIER_TRANSFERS_VIEW_COPY.emptyState[trade]),
      ).toBeDefined();
    },
  );

  it("shows the unallocated cash", () => {
    render(
      <ReconcileResultsView
        holdings={holdings}
        posture={Posture.Balanced}
        result={makeResult()}
      />,
    );
    expect(figure(RECONCILE_RESULTS_VIEW_COPY.unallocatedCash)).toBe(
      currencyFormatter.format(4105),
    );
  });

  it("shows the posture", () => {
    render(
      <ReconcileResultsView
        holdings={holdings}
        posture={Posture.Conservative}
        result={makeResult()}
      />,
    );
    expect(figure(RECONCILE_RESULTS_VIEW_COPY.posture)).toBe(
      RECONCILE_RESULTS_VIEW_COPY.postureLabels[Posture.Conservative],
    );
  });

  it("shows each cash tier's current balance and target", () => {
    render(
      <ReconcileResultsView
        holdings={holdings}
        posture={Posture.Balanced}
        result={makeResult()}
      />,
    );
    const row = screen
      .getByText(RECONCILE_RESULTS_VIEW_COPY.shortTerm)
      .closest("tr");
    expect(row?.textContent).toBe(
      `${RECONCILE_RESULTS_VIEW_COPY.shortTerm}${currencyFormatter.format(3000)}${currencyFormatter.format(2600)}`,
    );
  });

  it("shows a cash gap as a negative row under the tiers", () => {
    render(
      <ReconcileResultsView
        holdings={holdings}
        posture={Posture.Balanced}
        result={makeResult({ cashGap: 5010 })}
      />,
    );
    const row = screen.getByText(RECONCILE_RESULTS_VIEW_COPY.gap).closest("tr");
    expect(row?.textContent).toBe(
      `${RECONCILE_RESULTS_VIEW_COPY.gap}${currencyFormatter.format(-5010)}`,
    );
  });

  it("shows a cash gap without an alarm colour", () => {
    render(
      <ReconcileResultsView
        holdings={holdings}
        posture={Posture.Balanced}
        result={makeResult({ cashGap: 5010 })}
      />,
    );
    const row = screen.getByText(RECONCILE_RESULTS_VIEW_COPY.gap).closest("tr");
    expect(row?.outerHTML).not.toMatch(/destructive|red-|amber-/);
  });

  it("shows no gap row when there is enough cash", () => {
    render(
      <ReconcileResultsView
        holdings={holdings}
        posture={Posture.Balanced}
        result={makeResult({ cashGap: 0 })}
      />,
    );
    expect(screen.queryByText(RECONCILE_RESULTS_VIEW_COPY.gap)).toBeNull();
  });

  it("lists the recommended transfers", () => {
    render(
      <ReconcileResultsView
        holdings={holdings}
        posture={Posture.Balanced}
        result={makeResult({
          tierTransfers: [
            {
              amount: 400,
              from: ReconciliationAccountTier.ShortTerm,
              to: ReconciliationAccountTier.Reserve,
            },
          ],
        })}
      />,
    );
    const { tierLabel, transferArrow } = RECONCILE_TIER_TRANSFERS_VIEW_COPY;
    expect(
      screen.getByText(
        `${tierLabel[ReconciliationAccountTier.ShortTerm]} ${transferArrow} ${tierLabel[ReconciliationAccountTier.Reserve]}`,
      ),
    ).toBeDefined();
  });

  it("labels a holding deleted since the month was saved", () => {
    render(
      <ReconcileResultsView
        holdings={[]}
        posture={Posture.Balanced}
        result={makeResult({
          holdingAllocations: [{ accountId: "gone", allocatedAmount: 175 }],
        })}
      />,
    );
    expect(
      screen.getByText(RECONCILE_RESULTS_VIEW_COPY.deletedHolding),
    ).toBeDefined();
  });

  it("lists how a buy splits across holdings, skipping zero amounts", () => {
    render(
      <ReconcileResultsView
        holdings={holdings}
        posture={Posture.Balanced}
        result={makeResult({
          holdingAllocations: [
            { accountId: "stocks", allocatedAmount: 0 },
            { accountId: "bonds", allocatedAmount: 175 },
          ],
        })}
      />,
    );
    expect(
      screen.getByRole("list", {
        name: RECONCILE_RESULTS_VIEW_COPY.allocationsHeading,
      }).textContent,
    ).toBe(`Bonds${currencyFormatter.format(175)}`);
  });
});
