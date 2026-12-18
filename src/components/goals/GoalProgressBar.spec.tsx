import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  GOAL_CARD_COPY,
  GOAL_OVERSPENT_BAR_COPY,
} from "@/components/goals/copy";
import { GoalProgressBar } from "@/components/goals/GoalProgressBar";
import { computeGoalProgress } from "@/lib/goal-progress";

afterEach(cleanup);

interface BarFigures {
  cashCap?: number;
  fundedAmount: number;
  spentAmount: number;
  targetAmount: number;
}

function renderBar({
  cashCap,
  fundedAmount,
  spentAmount,
  targetAmount,
}: BarFigures) {
  const purchases =
    spentAmount > 0
      ? [{ amount: spentAmount, date: "2026-03-09", id: "p1" }]
      : [];
  return render(
    <GoalProgressBar
      cashCap={cashCap}
      progress={computeGoalProgress({ fundedAmount, purchases, targetAmount })}
      targetAmount={targetAmount}
    />,
  );
}

describe("GoalProgressBar — funded amount", () => {
  it("shows the funded amount formatted as currency", () => {
    renderBar({ fundedAmount: 2500, spentAmount: 0, targetAmount: 10000 });
    expect(screen.getByText("$2,500.00")).toBeDefined();
  });

  it("shows the target amount via the ofTarget copy", () => {
    renderBar({ fundedAmount: 1000, spentAmount: 0, targetAmount: 8000 });
    expect(
      screen.getByText(GOAL_CARD_COPY.ofTarget("$8,000.00")),
    ).toBeDefined();
  });
});

describe("GoalProgressBar — percent funded", () => {
  it("shows the funded percentage via the fundedLabel copy", () => {
    renderBar({ fundedAmount: 1000, spentAmount: 0, targetAmount: 4000 });
    expect(screen.getByText(GOAL_CARD_COPY.fundedLabel(25))).toBeDefined();
  });

  it("shows 0% funded when targetAmount is 0", () => {
    renderBar({ fundedAmount: 0, spentAmount: 0, targetAmount: 0 });
    expect(screen.getByText(GOAL_CARD_COPY.fundedLabel(0))).toBeDefined();
  });

  it("shows 100% when fully funded", () => {
    renderBar({ fundedAmount: 5000, spentAmount: 0, targetAmount: 5000 });
    expect(screen.getByText(GOAL_CARD_COPY.fundedLabel(100))).toBeDefined();
  });
});

describe("GoalProgressBar — amount remaining", () => {
  it("shows amount to go when not fully funded", () => {
    renderBar({ fundedAmount: 1000, spentAmount: 0, targetAmount: 5000 });
    expect(
      screen.getByText(GOAL_CARD_COPY.toGoLabel("$4,000.00")),
    ).toBeDefined();
  });

  it("does not show the to-go label when fully funded", () => {
    renderBar({ fundedAmount: 5000, spentAmount: 0, targetAmount: 5000 });
    expect(screen.queryByText(/to go/)).toBeNull();
  });
});

describe("GoalProgressBar — fully funded indicator", () => {
  it("shows the fully funded label when fundedAmount equals targetAmount", () => {
    renderBar({ fundedAmount: 3000, spentAmount: 0, targetAmount: 3000 });
    expect(screen.getByText(GOAL_CARD_COPY.fullyFunded)).toBeDefined();
  });

  it("shows the fully funded label when fundedAmount exceeds targetAmount", () => {
    renderBar({ fundedAmount: 4000, spentAmount: 0, targetAmount: 3000 });
    expect(screen.getByText(GOAL_CARD_COPY.fullyFunded)).toBeDefined();
  });

  it("does not show fully funded label when not fully funded", () => {
    renderBar({ fundedAmount: 2999, spentAmount: 0, targetAmount: 3000 });
    expect(screen.queryByText(GOAL_CARD_COPY.fullyFunded)).toBeNull();
  });

  it("shows what has been spent and what is still funded", () => {
    renderBar({ fundedAmount: 1200, spentAmount: 725.5, targetAmount: 3000 });
    expect(
      screen.getByText(GOAL_CARD_COPY.spentLabel("$725.50", "$474.50")),
    ).toBeDefined();
  });

  it("leaves out the spent line when nothing has been spent", () => {
    renderBar({ fundedAmount: 1200, spentAmount: 0, targetAmount: 3000 });
    expect(
      screen.queryByText(GOAL_CARD_COPY.spentLabel("$0.00", "$1,200.00")),
    ).toBeNull();
  });

  it("says a fully spent goal reached its funding target, without suggesting closing it", () => {
    renderBar({ fundedAmount: 3000, spentAmount: 3000, targetAmount: 3000 });
    expect(screen.getByText(GOAL_CARD_COPY.fullySpent)).toBeDefined();
  });

  it("styles a goal spent exactly to its target as a success", () => {
    renderBar({ fundedAmount: 3000, spentAmount: 3000, targetAmount: 3000 });
    expect(
      screen
        .getByText(GOAL_CARD_COPY.fullySpent)
        .classList.contains("text-green-600"),
    ).toBe(true);
  });
});

describe("GoalProgressBar — overspent", () => {
  const overspent = {
    fundedAmount: 7228.96,
    spentAmount: 7228.96,
    targetAmount: 3000,
  };

  it("says how far the goal is over its target", () => {
    renderBar(overspent);
    expect(
      screen.getByText(GOAL_CARD_COPY.overTargetLabel("$4,228.96")),
    ).toBeDefined();
  });

  it("shows the over-target line in the warning colour", () => {
    renderBar(overspent);
    expect(
      screen
        .getByText(GOAL_CARD_COPY.overTargetLabel("$4,228.96"))
        .parentElement?.classList.contains("text-amber-700"),
    ).toBe(true);
  });

  it("does not say it is 100% funded", () => {
    renderBar(overspent);
    expect(screen.queryByText(GOAL_CARD_COPY.fundedLabel(100))).toBeNull();
  });

  it("says it reached its funding target, in green", () => {
    renderBar(overspent);
    expect(
      screen
        .getByText(GOAL_CARD_COPY.fullySpent)
        .classList.contains("text-green-600"),
    ).toBe(true);
  });

  it("does not show an amount to go", () => {
    renderBar(overspent);
    expect(screen.queryByText(GOAL_CARD_COPY.toGoLabel("$0.00"))).toBeNull();
  });

  it("runs the funded segment to the target, as a share of what was spent", () => {
    renderBar(overspent);
    expect(screen.getByRole("progressbar").style.width).toBe(
      `${String((3000 / 7228.96) * 100)}%`,
    );
  });

  it("shows the spending past the target as a second segment", () => {
    renderBar(overspent);
    expect(screen.getByTestId("bar-overspent").style.width).toBe(
      `${String(100 - (3000 / 7228.96) * 100)}%`,
    );
  });

  it("explains the two segments on the over-target line", () => {
    renderBar(overspent);
    expect(screen.getByText(GOAL_OVERSPENT_BAR_COPY.hint)).toBeDefined();
  });

  it("reads the bar as funded to target and over by the excess", () => {
    renderBar(overspent);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuetext")).toBe(
      GOAL_OVERSPENT_BAR_COPY.valueText("$4,228.96"),
    );
  });
});

describe("GoalProgressBar — cash cap warning", () => {
  it("warns when the target is above the ledger's cash cap", () => {
    renderBar({
      cashCap: 500,
      fundedAmount: 0,
      spentAmount: 0,
      targetAmount: 1200,
    });
    expect(screen.queryByRole("button")).not.toBeNull();
  });

  it("does not warn when the target is within the cash cap", () => {
    renderBar({
      cashCap: 5000,
      fundedAmount: 0,
      spentAmount: 0,
      targetAmount: 1200,
    });
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("does not warn when the ledger has no cash cap", () => {
    renderBar({ fundedAmount: 0, spentAmount: 0, targetAmount: 1200 });
    expect(screen.queryByRole("button")).toBeNull();
  });
});
