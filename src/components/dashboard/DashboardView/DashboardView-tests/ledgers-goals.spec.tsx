import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  DashboardView,
  type DashboardViewProps,
} from "@/components/dashboard/DashboardView";
import {
  makeDashboardGoal,
  makeDashboardLedger,
  makeDashboardProps,
} from "@/components/dashboard/DashboardView/fixtures";
import { GOAL_CARD_COPY, GOALS_LIST_COPY } from "@/components/goals/copy";
import { OVERSPENT_LABEL_COPY } from "@/components/ledgers/copy";

afterEach(cleanup);

function renderView(overrides: Partial<DashboardViewProps> = {}) {
  render(<DashboardView {...makeDashboardProps(overrides)} />);
}

describe("DashboardView ledgers", () => {
  it("shows the ledgers' total", () => {
    renderView();
    expect(screen.getByText("$2,300.00")).toBeDefined();
  });

  it("lists an overspent ledger's balance in red", () => {
    renderView({
      ledgers: {
        ledgers: [
          makeDashboardLedger(),
          makeDashboardLedger({
            cashBalance: -130,
            id: "car",
            investmentBalance: 0,
            name: "Car",
          }),
        ],
        status: "ready",
      },
    });
    expect(screen.getByText("-$130.00").className).toContain(
      "text-destructive",
    );
  });

  it("flags no ledger when none is overspent", () => {
    renderView();
    expect(screen.queryByText(OVERSPENT_LABEL_COPY.label)).toBeNull();
  });
});

describe("DashboardView goals", () => {
  it("counts the open goals", () => {
    renderView();
    expect(screen.getByText(GOALS_LIST_COPY.goalCount(2))).toBeDefined();
  });

  it("counts the fully funded goals", () => {
    renderView();
    expect(screen.getByText(GOALS_LIST_COPY.fullyFundedCount(1))).toBeDefined();
  });

  describe("over a goal's target", () => {
    const goals: DashboardViewProps["goals"] = {
      goals: [
        makeDashboardGoal({
          name: "New Sofa",
          purchases: [{ amount: 1150, date: "2026-11-02", id: "p1" }],
          targetAmount: 1000,
        }),
      ],
      status: "ready",
    };

    it("names the goal", () => {
      renderView({ goals });
      expect(screen.getByText("New Sofa")).toBeDefined();
    });

    it("gives how far over it is in the warning tone", () => {
      renderView({ goals });
      expect(
        screen.getByText(GOAL_CARD_COPY.overTargetLabel("$150.00")).className,
      ).toContain("text-amber-700");
    });
  });

  it("doesn't call out a goal spent ahead of its funding", () => {
    renderView({
      goals: {
        goals: [
          makeDashboardGoal({
            fundedAmount: 100,
            name: "Spent Ahead",
            owedAmount: 200,
            purchases: [{ amount: 300, date: "2026-11-02", id: "p1" }],
          }),
        ],
        status: "ready",
      },
    });
    expect(screen.queryByText("Spent Ahead")).toBeNull();
  });
});
