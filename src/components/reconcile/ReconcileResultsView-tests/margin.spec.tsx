import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ReconcileResultsView } from "@/components/reconcile/ReconcileResultsView";
import { RECONCILE_RESULTS_VIEW_COPY } from "@/components/reconcile/ReconcileResultsView.copy";
import { Posture } from "@/lib/firebase/schema/investments";
import type { ReconciliationResult } from "@/lib/reconciliation/reconciliation-types";

afterEach(cleanup);

function makeResult(investmentMargin: number): ReconciliationResult {
  return {
    cashBalances: { longTerm: 5000, reserve: 1000, shortTerm: 3000 },
    cashGap: 0,
    grossInvestmentTarget: 210,
    holdingAllocations: [],
    investmentMargin,
    ledgerCash: 120,
    recommendedInvestment: 175,
    tierTargets: { longTerm: 4225, reserve: 2000, shortTerm: 2600 },
    tierTransfers: [],
    unallocatedCash: 4105,
  };
}

function renderMargin(investmentMargin: number): HTMLElement | null {
  render(
    <ReconcileResultsView
      holdings={[]}
      posture={Posture.Balanced}
      result={makeResult(investmentMargin)}
    />,
  );
  return (
    screen
      .getByText(RECONCILE_RESULTS_VIEW_COPY.investmentMargin)
      .parentElement?.querySelector("dd") ?? null
  );
}

describe("ReconcileResultsView investment margin", () => {
  it.each([
    ["ahead of target with a plus sign", 8850, "+$8,850.00"],
    ["short of target with a minus sign", -400, "−$400.00"],
    ["zero unsigned", 0, "$0.00"],
    ["dust under a cent as zero", -1e-9, "$0.00"],
  ])("shows a margin %s", (_name, margin, expected) => {
    expect(renderMargin(margin)?.textContent).toBe(expected);
  });

  it("shows a margin ahead of target in green", () => {
    expect(renderMargin(8850)?.classList.contains("text-green-600")).toBe(true);
  });

  it.each([
    ["short of target", -400],
    ["of zero", 0],
  ])("leaves a margin %s in the default colour", (_name, margin) => {
    expect(renderMargin(margin)?.className).toBe("font-medium tabular-nums");
  });
});
