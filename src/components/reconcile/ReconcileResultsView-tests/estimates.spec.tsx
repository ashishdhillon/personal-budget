import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ReconcileResultsView } from "@/components/reconcile/ReconcileResultsView";
import { RECONCILE_RESULTS_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileResultsView.copy";
import { Posture } from "@/lib/firebase/schema/investments";
import { makeReconciliationResult } from "@/lib/reconciliation/fixtures";

afterEach(cleanup);

function renderView(estimatedBillCount?: number) {
  render(
    <ReconcileResultsView
      estimatedBillCount={estimatedBillCount}
      holdings={[]}
      posture={Posture.Balanced}
      result={makeReconciliationResult()}
    />,
  );
}

describe("ReconcileResultsView — estimated bills", () => {
  it("says how many bills are estimated", () => {
    renderView(3);
    expect(screen.getByText(COPY.estimatedBills(3))).toBeDefined();
  });

  it("names a single estimated bill in the singular", () => {
    expect(COPY.estimatedBills(1)).toBe("Includes 1 estimated bill");
  });

  it("says nothing when no bill is estimated", () => {
    renderView(0);
    expect(screen.queryByText(/estimated bill/)).toBeNull();
  });

  it("says nothing by default", () => {
    renderView();
    expect(screen.queryByText(/estimated bill/)).toBeNull();
  });
});
