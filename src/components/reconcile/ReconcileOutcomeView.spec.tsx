import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { RECONCILE_MISSING_INPUTS_VIEW_COPY } from "@/components/reconcile/ReconcileMissingInputsView.copy";
import {
  ReconcileOutcomeView,
  type ReconcileOutcomeViewProps,
} from "@/components/reconcile/ReconcileOutcomeView";
import { RECONCILE_OUTCOME_VIEW_COPY } from "@/components/reconcile/ReconcileOutcomeView.copy";
import { RECONCILE_RESULTS_VIEW_COPY } from "@/components/reconcile/ReconcileResultsView.copy";
import { Posture } from "@/lib/firebase/schema/investments";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import { makeReconciliationResult } from "@/lib/reconciliation/fixtures";
import type { ReconciliationOutcome } from "@/lib/reconciliation/reconciliation-types";

afterEach(cleanup);

const outcome: ReconciliationOutcome = {
  completeness: {
    isComplete: true,
    missingAccountIds: [],
  },
  estimatedExpenseIds: [],
  holdingsNeeded: false,
  missingCardIds: [],
  missingHoldingIds: [],
  result: makeReconciliationResult(),
};

function renderView(props: Partial<ReconcileOutcomeViewProps> = {}) {
  render(
    <ReconcileOutcomeView
      accounts={[
        {
          id: "a1",
          name: "Checking",
          tier: ReconciliationAccountTier.ShortTerm,
        },
      ]}
      cards={[]}
      holdings={[]}
      outcome={outcome}
      posture={Posture.Balanced}
      {...props}
    />,
  );
}

describe("ReconcileOutcomeView", () => {
  it("says how many bills the result estimates", () => {
    renderView({
      outcome: { ...outcome, estimatedExpenseIds: ["power", "water"] },
    });
    expect(
      screen.getByText(RECONCILE_RESULTS_VIEW_COPY.estimatedBills(2)),
    ).toBeDefined();
  });

  it("shows the missing inputs when there is no result", () => {
    renderView({ outcome: { ...outcome, result: undefined } });
    expect(
      screen.getByText(RECONCILE_MISSING_INPUTS_VIEW_COPY.heading),
    ).toBeDefined();
  });

  it("links to Ledgers when there are none", () => {
    renderView({ hasNoLedgers: true });
    const link = screen.getByText(RECONCILE_OUTCOME_VIEW_COPY.noLedgers);
    expect(link.closest("a")?.getAttribute("href")).toBe("/ledgers");
  });

  it("omits the no-ledgers note by default", () => {
    renderView();
    expect(
      screen.queryByText(RECONCILE_OUTCOME_VIEW_COPY.noLedgers),
    ).toBeNull();
  });

  it("asks for a reload when the figures couldn't be refreshed", () => {
    renderView({ refreshFailed: true });
    expect(screen.getByRole("alert").textContent).toBe(
      RECONCILE_OUTCOME_VIEW_COPY.refreshFailed,
    );
  });

  it("shows the posture beside a result worked out with it", () => {
    renderView();
    expect(screen.getByText(RECONCILE_RESULTS_VIEW_COPY.posture)).toBeDefined();
  });
});
