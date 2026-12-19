import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  DashboardView,
  type DashboardViewProps,
} from "@/components/dashboard/DashboardView";
import { DASHBOARD_VIEW_COPY as COPY } from "@/components/dashboard/DashboardView/DashboardView.copy";
import {
  makeDashboardProps,
  makeOutcome,
} from "@/components/dashboard/DashboardView/fixtures";
import { MISSING_INPUTS_CARD_COPY } from "@/components/investments/copy";
import { RECONCILE_RESULTS_VIEW_COPY } from "@/components/reconcile/ReconcileResultsView.copy";
import {
  makeClosedMonth,
  makeReconciliationResult,
} from "@/lib/reconciliation/fixtures";

afterEach(cleanup);

function renderView(overrides: Partial<DashboardViewProps> = {}) {
  render(<DashboardView {...makeDashboardProps(overrides)} />);
}

function renderReconcile(overrides: Partial<DashboardViewProps["reconcile"]>) {
  renderView({
    reconcile: { ...makeDashboardProps().reconcile, ...overrides },
  });
}

describe("DashboardView reconcile", () => {
  it("counts every balance still to enter", () => {
    renderReconcile({
      outcome: makeOutcome({
        completeness: { isComplete: false, missingAccountIds: ["a"] },
        missingCardIds: ["b"],
        missingHoldingIds: ["c", "d"],
        result: undefined,
      }),
    });
    expect(screen.getByText(COPY.balancesToEnter(4))).toBeDefined();
  });

  it("shows the unallocated cash once every balance is in", () => {
    renderReconcile({
      outcome: makeOutcome({
        result: makeReconciliationResult({ unallocatedCash: 725 }),
      }),
    });
    expect(screen.getByText(COPY.unallocatedCash("$725.00"))).toBeDefined();
  });

  it("shows a cash gap without an alarm colour", () => {
    renderReconcile({
      outcome: makeOutcome({
        result: makeReconciliationResult({ cashGap: 240, unallocatedCash: 0 }),
      }),
    });
    expect(screen.getByText(COPY.cashGap("$240.00")).className).not.toContain(
      "text-destructive",
    );
  });

  it("asks for a holding when the ledgers need one", () => {
    renderReconcile({
      outcome: makeOutcome({ holdingsNeeded: true, result: undefined }),
    });
    expect(
      screen.getByText(MISSING_INPUTS_CARD_COPY.holdings.title),
    ).toBeDefined();
  });

  it.each([true, false])(
    "says a holding can't be read rather than asking for one (others needed: %s)",
    (holdingsNeeded) => {
      renderReconcile({
        hasUnreadableHolding: true,
        outcome: makeOutcome({ holdingsNeeded, result: undefined }),
      });
      expect(screen.getByText(COPY.unreadableHolding)).toBeDefined();
    },
  );

  it("gives a sale last month closed with", () => {
    renderReconcile({
      lastClosed: makeClosedMonth({
        outcome: makeOutcome({
          result: makeReconciliationResult({ recommendedInvestment: -75 }),
        }),
      }),
    });
    expect(
      screen.getByText(COPY.lastResult.toSell("October 2026", "$75.00")),
    ).toBeDefined();
  });

  it("gives a cash gap last month closed with before any trade", () => {
    renderReconcile({
      lastClosed: makeClosedMonth({
        outcome: makeOutcome({
          result: makeReconciliationResult({
            cashGap: 310,
            recommendedInvestment: -75,
          }),
        }),
      }),
    });
    expect(
      screen.getByText(COPY.lastResult.cashGap("October 2026", "$310.00")),
    ).toBeDefined();
  });

  it("says when last month can't be read", () => {
    renderReconcile({ isLastUnavailable: true, lastClosed: undefined });
    expect(
      screen.getByText(COPY.lastUnavailable("October 2026")),
    ).toBeDefined();
  });

  it("says when the figure counts estimated bills", () => {
    renderReconcile({
      outcome: makeOutcome({ estimatedExpenseIds: ["electric", "water"] }),
    });
    expect(
      screen.getByText(RECONCILE_RESULTS_VIEW_COPY.estimatedBills(2)),
    ).toBeDefined();
  });

  it("says when last month closed without a result", () => {
    renderReconcile({
      lastClosed: makeClosedMonth({
        outcome: makeOutcome({ result: undefined }),
      }),
    });
    expect(
      screen.getByText(COPY.closedWithoutResult("October 2026")),
    ).toBeDefined();
  });
});
