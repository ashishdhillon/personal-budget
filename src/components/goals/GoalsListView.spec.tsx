import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PAGE_BREADCRUMB_COPY } from "@/components/breadcrumb/PageBreadcrumb";
import {
  GOAL_CASH_CAP_WARNING_COPY,
  GOALS_LIST_COPY,
} from "@/components/goals/copy";
import { GoalsListView } from "@/components/goals/GoalsListView";
import type { FundedSavingsGoal } from "@/lib/firebase/schema/savings-goals";

afterEach(cleanup);

function makeGoal(
  overrides: Partial<FundedSavingsGoal> = {},
): FundedSavingsGoal {
  return {
    id: "goal-1",
    ledgerId: "ledger-1",
    name: "Emergency Fund",
    targetAmount: 5000,
    fundedAmount: 1000,
    owedAmount: 0,
    priority: 1,
    kind: "single",
    purchases: [],
    closedPeriods: [],
    ...overrides,
  };
}

const ledgerNames: Record<string, string> = {
  "ledger-1": "Primary",
  "ledger-2": "Savings",
};

describe("GoalsListView — title", () => {
  it("has a breadcrumb back to the dashboard", () => {
    render(
      <GoalsListView goals={[]} ledgerNames={ledgerNames} isLoading={false} />,
    );
    expect(
      screen.getByRole("navigation", { name: PAGE_BREADCRUMB_COPY.navLabel })
        .textContent,
    ).toBe(`${PAGE_BREADCRUMB_COPY.dashboard} / ${GOALS_LIST_COPY.title}`);
  });

  describe("renders the page title", () => {
    it("shows the Goals title", () => {
      render(
        <GoalsListView
          goals={[]}
          ledgerNames={ledgerNames}
          isLoading={false}
        />,
      );
      expect(
        screen.getByRole("heading", { name: GOALS_LIST_COPY.title }),
      ).toBeDefined();
    });
  });
});

describe("GoalsListView — empty state", () => {
  describe("shows empty state when there are no goals", () => {
    it("renders the empty state message when goals array is empty", () => {
      render(
        <GoalsListView
          goals={[]}
          ledgerNames={ledgerNames}
          isLoading={false}
        />,
      );
      expect(screen.getByText(GOALS_LIST_COPY.emptyStateMessage)).toBeDefined();
    });

    it("does not render any goal links in empty state", () => {
      render(
        <GoalsListView
          goals={[]}
          ledgerNames={ledgerNames}
          isLoading={false}
        />,
      );
      const breadcrumb = screen.getByRole("navigation", {
        name: PAGE_BREADCRUMB_COPY.navLabel,
      });
      expect(
        screen
          .queryAllByRole("link")
          .filter((link) => !breadcrumb.contains(link)),
      ).toEqual([]);
    });
  });
});

describe("GoalsListView — error state", () => {
  describe("shows error message when error is present", () => {
    it("renders the error message when error is provided", () => {
      render(
        <GoalsListView
          goals={[]}
          ledgerNames={ledgerNames}
          isLoading={false}
          error={new Error("Firebase permission denied")}
        />,
      );
      expect(screen.getByText(GOALS_LIST_COPY.errorMessage)).toBeDefined();
    });

    it("does not render the empty state when error is present", () => {
      render(
        <GoalsListView
          goals={[]}
          ledgerNames={ledgerNames}
          isLoading={false}
          error={new Error("Firebase permission denied")}
        />,
      );
      expect(screen.queryByText(GOALS_LIST_COPY.emptyStateMessage)).toBeNull();
    });

    it("does not render the summary line when error is present", () => {
      render(
        <GoalsListView
          goals={[makeGoal({ id: "g1", name: "Emergency Fund" })]}
          ledgerNames={ledgerNames}
          isLoading={false}
          error={new Error("Firebase permission denied")}
        />,
      );
      expect(screen.queryByText(GOALS_LIST_COPY.goalCount(1))).toBeNull();
    });
  });
});

describe("GoalsListView — fullyFundedCount", () => {
  describe("counts fully funded goals", () => {
    it("counts goals where fundedAmount >= targetAmount and targetAmount > 0", () => {
      const goals = [
        makeGoal({ id: "g1", targetAmount: 5000, fundedAmount: 5000 }),
        makeGoal({ id: "g2", targetAmount: 5000, fundedAmount: 3000 }),
      ];
      const { container } = render(
        <GoalsListView
          goals={goals}
          ledgerNames={ledgerNames}
          isLoading={false}
        />,
      );
      const summaryParagraph = container.querySelector(
        "p.text-muted-foreground",
      );
      expect(summaryParagraph?.textContent).toContain(
        GOALS_LIST_COPY.fullyFundedCount(1),
      );
    });

    it("does not count a goal with targetAmount === 0 as fully funded", () => {
      const goals = [
        makeGoal({ id: "g1", targetAmount: 0, fundedAmount: 0 }),
        makeGoal({ id: "g2", targetAmount: 5000, fundedAmount: 5000 }),
      ];
      const { container } = render(
        <GoalsListView
          goals={goals}
          ledgerNames={ledgerNames}
          isLoading={false}
        />,
      );
      const summaryParagraph = container.querySelector(
        "p.text-muted-foreground",
      );
      expect(summaryParagraph?.textContent).toContain(
        GOALS_LIST_COPY.fullyFundedCount(1),
      );
      expect(summaryParagraph?.textContent).not.toContain(
        GOALS_LIST_COPY.fullyFundedCount(2),
      );
    });
  });
});

describe("GoalsListView — fullyFundedCount with purchases", () => {
  it("counts a goal whose purchases reached its target", () => {
    const { container } = render(
      <GoalsListView
        goals={[
          makeGoal({
            targetAmount: 1000,
            fundedAmount: 200,
            owedAmount: 0,
            purchases: [{ id: "p1", amount: 1000, date: "2026-03-09" }],
          }),
        ]}
        ledgerNames={ledgerNames}
        isLoading={false}
      />,
    );
    expect(
      container.querySelector("p.text-muted-foreground")?.textContent,
    ).toContain(GOALS_LIST_COPY.fullyFundedCount(1));
  });

  it("leaves out a goal whose purchases passed its target", () => {
    const { container } = render(
      <GoalsListView
        goals={[
          makeGoal({
            targetAmount: 3000,
            fundedAmount: 7228.96,
            owedAmount: 0,
            purchases: [{ id: "p1", amount: 7228.96, date: "2026-03-09" }],
          }),
        ]}
        ledgerNames={ledgerNames}
        isLoading={false}
      />,
    );
    expect(
      container.querySelector("p.text-muted-foreground")?.textContent,
    ).toContain(GOALS_LIST_COPY.fullyFundedCount(0));
  });
});

describe("GoalsListView — populated state", () => {
  describe("renders a card for each goal", () => {
    it("renders goal names for all goals", () => {
      const goals = [
        makeGoal({ id: "g1", name: "Emergency Fund", ledgerId: "ledger-1" }),
        makeGoal({ id: "g2", name: "Vacation", ledgerId: "ledger-2" }),
      ];
      render(
        <GoalsListView
          goals={goals}
          ledgerNames={ledgerNames}
          isLoading={false}
        />,
      );
      expect(screen.getByText("Emergency Fund")).toBeDefined();
      expect(screen.getByText("Vacation")).toBeDefined();
    });

    it("does not render the empty state when goals exist", () => {
      render(
        <GoalsListView
          goals={[makeGoal()]}
          ledgerNames={ledgerNames}
          isLoading={false}
        />,
      );
      expect(screen.queryByText(GOALS_LIST_COPY.emptyStateMessage)).toBeNull();
    });
  });

  describe("does not show empty state while loading", () => {
    it("hides the empty state message while isLoading is true", () => {
      render(
        <GoalsListView goals={[]} ledgerNames={ledgerNames} isLoading={true} />,
      );
      expect(screen.queryByText(GOALS_LIST_COPY.emptyStateMessage)).toBeNull();
    });
  });
});

describe("GoalsListView — completed goals", () => {
  const goals = [
    makeGoal({ id: "open", name: "Emergency Fund" }),
    makeGoal({ id: "early", name: "Concert", closedAt: "2026-02-20" }),
    makeGoal({ id: "late", name: "Laptop", closedAt: "2026-03-05" }),
  ];

  function renderGoals() {
    render(
      <GoalsListView
        goals={goals}
        ledgerNames={ledgerNames}
        isLoading={false}
      />,
    );
  }

  /** Opens Completed Goals, and returns its panel. */
  function openCompletedTab(): HTMLElement {
    const tab = screen.getByRole("tab", {
      name: GOALS_LIST_COPY.completedTab(2),
    });
    fireEvent.click(tab);
    const panel = document.getElementById(
      tab.getAttribute("aria-controls") ?? "",
    );
    if (panel === null) throw new Error("No Completed Goals panel");
    return panel;
  }

  it("lists only open goals at first", () => {
    renderGoals();
    expect(screen.queryByText("Concert")).toBeNull();
  });

  it("counts only open goals in the summary", () => {
    renderGoals();
    expect(
      screen.getByText(GOALS_LIST_COPY.goalCount(1), { exact: false }),
    ).toBeDefined();
  });

  it("lists closed goals under Completed Goals, latest first", () => {
    renderGoals();
    const links = within(openCompletedTab()).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/goals/late/purchase",
      "/goals/early/purchase",
    ]);
  });

  it("says when no goal has closed yet", () => {
    render(
      <GoalsListView
        goals={[makeGoal()]}
        ledgerNames={ledgerNames}
        isLoading={false}
      />,
    );
    fireEvent.click(
      screen.getByRole("tab", { name: GOALS_LIST_COPY.completedTab(0) }),
    );
    expect(
      screen.getByText(GOALS_LIST_COPY.completedEmptyMessage),
    ).toBeDefined();
  });
});

describe("GoalsListView — ledger cash caps", () => {
  it("warns on a goal whose target is above its own ledger's cash cap", () => {
    render(
      <GoalsListView
        goals={[makeGoal()]}
        ledgerNames={ledgerNames}
        ledgerCashCaps={{ "ledger-1": 500, "ledger-2": 9000 }}
        isLoading={false}
      />,
    );
    expect(
      screen.queryByText(GOAL_CASH_CAP_WARNING_COPY.label("$500.00")),
    ).not.toBeNull();
  });
});
