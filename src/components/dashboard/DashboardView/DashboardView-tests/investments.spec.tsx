import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  DashboardView,
  type DashboardViewProps,
} from "@/components/dashboard/DashboardView";
import { DASHBOARD_VIEW_COPY as COPY } from "@/components/dashboard/DashboardView/DashboardView.copy";
import { makeDashboardProps } from "@/components/dashboard/DashboardView/fixtures";
import {
  RECOMMENDATION_CARD_COPY,
  TARGET_ALLOCATION_COPY,
} from "@/components/investments/copy";
import { makeInvestmentsSummaryData } from "@/lib/reconciliation/fixtures";

afterEach(cleanup);

function renderView(overrides: Partial<DashboardViewProps> = {}) {
  render(<DashboardView {...makeDashboardProps(overrides)} />);
}

describe("DashboardView investments", () => {
  it("shows the recommended trade", () => {
    renderView();
    expect(
      screen.getByText(RECOMMENDATION_CARD_COPY.buy("$330.00")),
    ).toBeDefined();
  });

  it("sets each holding's share against its target", () => {
    renderView();
    expect(
      screen.getByText(TARGET_ALLOCATION_COPY.current(65, 5)),
    ).toBeDefined();
  });

  it("shows a holding's target until a month is saved", () => {
    renderView({
      investments: { data: makeInvestmentsSummaryData(), status: "ready" },
    });
    expect(
      screen.getByText(TARGET_ALLOCATION_COPY.targetLabel(60)),
    ).toBeDefined();
  });

  it("shows only targets when a holding has no balance for the month", () => {
    const { data } = makeDashboardProps().investments;
    renderView({
      investments: {
        data: {
          ...data,
          holdingSnapshot: {
            holdingBalances: { "acct-stocks": 6500 },
            month: "2026-10",
          },
        },
        status: "ready",
      },
    });
    expect(
      [60, 40].map((percent) =>
        screen.queryByText(TARGET_ALLOCATION_COPY.targetLabel(percent)),
      ),
    ).not.toContain(null);
  });

  it("recommends nothing without ledgers", () => {
    renderView({
      investments: {
        data: makeInvestmentsSummaryData({ ledgerFigures: [] }),
        status: "ready",
      },
    });
    expect(screen.getByText(COPY.noLedgers)).toBeDefined();
  });
});
