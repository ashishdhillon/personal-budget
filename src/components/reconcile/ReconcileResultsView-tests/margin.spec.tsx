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

  it.each([
    ["ahead of target", 8850, "text-green-600"],
    ["short of target", -400, "text-amber-700"],
  ])("colours a margin %s", (_name, margin, colour) => {
    expect(renderMargin(margin)?.classList.contains(colour)).toBe(true);
  });

  it("leaves a zero margin in the default colour", () => {
    expect(renderMargin(0)?.className).toBe("font-medium tabular-nums");
  });
});
