import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  GOAL_CARD_COPY,
  GOAL_CASH_CAP_WARNING_COPY,
  GOALS_LIST_COPY,
} from "@/components/goals/copy";
import { GoalCard } from "@/components/goals/GoalCard";
import type { FundedSavingsGoal } from "@/lib/firebase/schema/savings-goals";

afterEach(cleanup);

function makeGoal(
  overrides: Partial<FundedSavingsGoal> = {},
): FundedSavingsGoal {
  return {
    id: "goal-abc",
    ledgerId: "ledger-1",
    name: "Emergency Fund",
    targetAmount: 5000,
    fundedAmount: 1000,
    owedAmount: 0,
    priority: 2,
    kind: "single",
    purchases: [],
    closedPeriods: [],
    ...overrides,
  };
}

describe("GoalCard — content", () => {
  describe("renders the goal name", () => {
    it("shows the goal name prominently", () => {
      render(
        <GoalCard goal={makeGoal({ name: "Vacation" })} ledgerName="Primary" />,
      );
      expect(screen.getByText("Vacation")).toBeDefined();
    });
  });

  describe("renders the ledger name in the eyebrow", () => {
    it("shows the ledger name in upper case in the eyebrow", () => {
      render(<GoalCard goal={makeGoal()} ledgerName="My Ledger" />);
      expect(screen.getByText(/MY LEDGER/)).toBeDefined();
    });
  });

  describe("renders the priority in the eyebrow", () => {
    it("shows the formatted priority label in the eyebrow", () => {
      render(
        <GoalCard goal={makeGoal({ priority: 3 })} ledgerName="Primary" />,
      );
      expect(
        screen.getByText(GOAL_CARD_COPY.priorityLabel(3), { exact: false }),
      ).toBeDefined();
    });
  });

  describe("renders funding amounts", () => {
    it("shows the funded amount formatted as currency", () => {
      render(
        <GoalCard
          goal={makeGoal({ fundedAmount: 2500 })}
          ledgerName="Primary"
        />,
      );
      expect(screen.getByText("$2,500.00")).toBeDefined();
    });

    it("shows the target amount via the ofTarget copy", () => {
      render(
        <GoalCard
          goal={makeGoal({ targetAmount: 10000 })}
          ledgerName="Primary"
        />,
      );
      expect(
        screen.getByText(GOAL_CARD_COPY.ofTarget("$10,000.00")),
      ).toBeDefined();
    });
  });

  describe("renders percent funded footer", () => {
    it("shows the funded percentage", () => {
      render(
        <GoalCard
          goal={makeGoal({ fundedAmount: 1000, targetAmount: 4000 })}
          ledgerName="Primary"
        />,
      );
      expect(screen.getByText(GOAL_CARD_COPY.fundedLabel(25))).toBeDefined();
    });
  });

  describe("when fully funded", () => {
    it("does not show 'to go' label when fully funded", () => {
      render(
        <GoalCard
          goal={makeGoal({ fundedAmount: 5000, targetAmount: 5000 })}
          ledgerName="Primary"
        />,
      );
      expect(screen.queryByText(/to go/)).toBeNull();
    });
  });

  describe("renders the fully funded label", () => {
    it("shows the fully funded label when fundedAmount equals targetAmount", () => {
      render(
        <GoalCard
          goal={makeGoal({ fundedAmount: 5000, targetAmount: 5000 })}
          ledgerName="Primary"
        />,
      );
      expect(screen.getByText(GOAL_CARD_COPY.fullyFunded)).toBeDefined();
    });

    it("shows the fully funded label when fundedAmount exceeds targetAmount", () => {
      render(
        <GoalCard
          goal={makeGoal({ fundedAmount: 6000, targetAmount: 5000 })}
          ledgerName="Primary"
        />,
      );
      expect(screen.getByText(GOAL_CARD_COPY.fullyFunded)).toBeDefined();
    });

    it("does not show the fully funded label when not fully funded", () => {
      render(
        <GoalCard
          goal={makeGoal({ fundedAmount: 4999, targetAmount: 5000 })}
          ledgerName="Primary"
        />,
      );
      expect(screen.queryByText(GOAL_CARD_COPY.fullyFunded)).toBeNull();
    });

    it("does not show the fully funded label when targetAmount is 0", () => {
      render(
        <GoalCard
          goal={makeGoal({ fundedAmount: 0, targetAmount: 0 })}
          ledgerName="Primary"
        />,
      );
      expect(screen.queryByText(GOAL_CARD_COPY.fullyFunded)).toBeNull();
    });
  });

  describe("when spent past its target", () => {
    const overspent = makeGoal({
      fundedAmount: 7228.96,
      owedAmount: 0,
      kind: "multi",
      purchases: [
        { id: "p1", amount: 5025.31, date: "2026-11-24" },
        { id: "p2", amount: 2203.65, date: "2026-12-16" },
      ],
      targetAmount: 3000,
    });

    it("shows its status as overspent", () => {
      render(<GoalCard goal={overspent} ledgerName="Spending" />);
      expect(screen.getByText(GOALS_LIST_COPY.etaOverspent)).toBeDefined();
    });

    it("shows its overspent status in the warning colour", () => {
      render(<GoalCard goal={overspent} ledgerName="Spending" />);
      expect(
        screen
          .getByText(GOALS_LIST_COPY.etaOverspent)
          .classList.contains("text-amber-700"),
      ).toBe(true);
    });

    it("does not show its status as funded", () => {
      render(<GoalCard goal={overspent} ledgerName="Spending" />);
      expect(screen.queryByText(GOALS_LIST_COPY.etaFunded)).toBeNull();
    });

    it("says how far it is over target", () => {
      render(<GoalCard goal={overspent} ledgerName="Spending" />);
      expect(
        screen.getByText(GOAL_CARD_COPY.overTargetLabel("$4,228.96")),
      ).toBeDefined();
    });
  });

  describe("renders amount-to-go when not fully funded", () => {
    it("shows '$Y to go' when fundedAmount < targetAmount", () => {
      render(
        <GoalCard
          goal={makeGoal({ fundedAmount: 1000, targetAmount: 5000 })}
          ledgerName="Primary"
        />,
      );
      expect(
        screen.getByText(GOAL_CARD_COPY.toGoLabel("$4,000.00")),
      ).toBeDefined();
    });
  });
});

describe("GoalCard — navigation", () => {
  describe("links to the purchase page", () => {
    it("contains an anchor linking to /goals/[goalId]/purchase", () => {
      render(
        <GoalCard goal={makeGoal({ id: "goal-abc" })} ledgerName="Primary" />,
      );
      const link = screen.getByRole("link");
      expect(link.getAttribute("href")).toBe("/goals/goal-abc/purchase");
    });
  });
});

describe("GoalCard — purchases", () => {
  it("shows what has been spent on a partly bought goal", () => {
    render(
      <GoalCard
        goal={makeGoal({
          targetAmount: 3000,
          fundedAmount: 1200,
          owedAmount: 0,
          purchases: [
            { id: "p1", amount: 640, date: "2026-03-09", transactionId: "t1" },
          ],
        })}
        ledgerName="Travel"
      />,
    );
    expect(
      screen.getByText(GOAL_CARD_COPY.spentLabel("$640.00", "$560.00")),
    ).toBeDefined();
  });
});

describe("GoalCard — a closed goal", () => {
  const closed = makeGoal({
    closedAt: "2026-02-20",
    fundedAmount: 5000,
    owedAmount: 0,
    targetAmount: 5000,
  });

  it("says when it closed in place of its priority", () => {
    render(<GoalCard goal={closed} ledgerName="Primary" />);
    expect(
      screen.getByText(
        new RegExp(GOAL_CARD_COPY.closedLabel("Feb 20, 2026").toUpperCase()),
      ),
    ).toBeDefined();
  });

  it("says what it spent instead of its funding", () => {
    render(<GoalCard goal={closed} ledgerName="Primary" />);
    expect(
      screen.getByText(GOAL_CARD_COPY.closedSpentLabel("$0.00", "$5,000.00")),
    ).toBeDefined();
  });

  it("shows no fully funded label", () => {
    render(<GoalCard goal={closed} ledgerName="Primary" />);
    expect(screen.queryByText(GOAL_CARD_COPY.fullyFunded)).toBeNull();
  });
});

describe("GoalCard — a target above the ledger's cash cap", () => {
  const warning = GOAL_CASH_CAP_WARNING_COPY.label("$500.00");

  it("warns when the target is above the ledger's cash cap", () => {
    render(
      <GoalCard goal={makeGoal()} ledgerCashCap={500} ledgerName="Primary" />,
    );
    expect(screen.queryByText(warning)).not.toBeNull();
  });

  it("doesn't warn when the target is within the ledger's cash cap", () => {
    render(
      <GoalCard goal={makeGoal()} ledgerCashCap={9000} ledgerName="Primary" />,
    );
    expect(
      screen.queryByText(GOAL_CASH_CAP_WARNING_COPY.label("$9,000.00")),
    ).toBeNull();
  });
});

describe("GoalCard — owed", () => {
  const purchase = {
    amount: 5000,
    date: "2026-03-09",
    id: "p1",
    transactionId: "t1",
  };

  it("says an open goal is owed in its status", () => {
    render(
      <GoalCard
        goal={makeGoal({
          kind: "multi",
          owedAmount: 4000,
          purchases: [purchase],
        })}
        ledgerName="Primary"
      />,
    );
    expect(screen.getByText(GOALS_LIST_COPY.etaOwed)).toBeDefined();
  });

  it("says how much a closed goal spent ahead of its funding", () => {
    render(
      <GoalCard
        goal={makeGoal({
          closedAt: "2026-03-09",
          owedAmount: 4000,
          purchases: [purchase],
        })}
        ledgerName="Primary"
      />,
    );
    expect(
      screen.getByText(GOAL_CARD_COPY.spentAheadLabel("$4,000.00"), {
        exact: false,
      }),
    ).toBeDefined();
  });

  it("says nothing about spending ahead for a fully funded closed goal", () => {
    render(
      <GoalCard
        goal={makeGoal({
          closedAt: "2026-03-09",
          fundedAmount: 5000,
          owedAmount: 0,
          purchases: [purchase],
        })}
        ledgerName="Primary"
      />,
    );
    expect(
      screen.queryByText(GOAL_CARD_COPY.spentAheadLabel("").trim(), {
        exact: false,
      }),
    ).toBeNull();
  });
});
