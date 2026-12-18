import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { GOAL_SIBLING_PROJECTIONS_COPY } from "@/components/goal-purchase/copy";
import { GoalSiblingProjections } from "@/components/goal-purchase/GoalSiblingProjections";
import type { FundedSavingsGoal } from "@/lib/firebase/schema/savings-goals";

afterEach(cleanup);

function makeGoal(
  overrides: Partial<FundedSavingsGoal> = {},
): FundedSavingsGoal {
  return {
    id: "goal-1",
    ledgerId: "ledger-1",
    name: "Emergency Fund",
    targetAmount: 1000,
    fundedAmount: 0,
    owedAmount: 0,
    priority: 1,
    kind: "single",
    purchases: [],
    closedPeriods: [],
    ...overrides,
  };
}

const purchasedGoal = makeGoal({
  id: "purchased",
  name: "Monitor",
  priority: 1,
});

const referenceDate = new Date(2025, 5, 1);

describe("GoalSiblingProjections — structure", () => {
  describe("renders the section title", () => {
    it("shows the sibling projections title", () => {
      render(
        <GoalSiblingProjections
          monthlyAllocation={500}
          purchasedGoal={purchasedGoal}
          referenceDate={referenceDate}
          siblingGoals={[makeGoal({ id: "g2", name: "Vacation" })]}
        />,
      );
      expect(
        screen.getByText(GOAL_SIBLING_PROJECTIONS_COPY.title),
      ).toBeDefined();
    });
  });

  describe("renders the footer note", () => {
    it("shows the footer text", () => {
      render(
        <GoalSiblingProjections
          monthlyAllocation={500}
          purchasedGoal={purchasedGoal}
          referenceDate={referenceDate}
          siblingGoals={[makeGoal({ id: "g2", name: "Vacation" })]}
        />,
      );
      expect(
        screen.getByText(GOAL_SIBLING_PROJECTIONS_COPY.footer),
      ).toBeDefined();
    });
  });
});

describe("GoalSiblingProjections — table", () => {
  describe("renders sibling goal rows", () => {
    it("shows each sibling goal name", () => {
      render(
        <GoalSiblingProjections
          monthlyAllocation={500}
          purchasedGoal={purchasedGoal}
          referenceDate={referenceDate}
          siblingGoals={[
            makeGoal({ id: "g2", name: "Laptop", priority: 2 }),
            makeGoal({ id: "g3", name: "Keyboard", priority: 3 }),
          ]}
        />,
      );
      expect(screen.getByText("Laptop")).toBeDefined();
      expect(screen.getByText("Keyboard")).toBeDefined();
    });

    it("shows projected ETA dates when monthly allocation is non-zero", () => {
      render(
        <GoalSiblingProjections
          monthlyAllocation={1200}
          purchasedGoal={purchasedGoal}
          referenceDate={referenceDate}
          siblingGoals={[
            makeGoal({
              id: "g2",
              name: "Vacation",
              priority: 2,
              targetAmount: 600,
              fundedAmount: 0,
              owedAmount: 0,
            }),
          ]}
        />,
      );
      // With allocation, we should NOT see placeholder for both columns
      const placeholders = screen.queryAllByText(
        GOAL_SIBLING_PROJECTIONS_COPY.etaPlaceholder,
      );
      // Both ETAs should resolve to concrete dates — no placeholders expected
      expect(placeholders.length).toBe(0);
    });
  });

  describe("excludes fully-funded siblings from the New ETA denominator", () => {
    it("shows concrete ETAs for unfunded siblings when a fully-funded sibling is present", () => {
      // "Vacation" is unfunded; "Already Funded" is fully funded.
      // The funded sibling is filtered out of the table entirely.
      // "Vacation" should show concrete ETAs (no placeholders).
      render(
        <GoalSiblingProjections
          monthlyAllocation={1200}
          purchasedGoal={purchasedGoal}
          referenceDate={referenceDate}
          siblingGoals={[
            makeGoal({
              id: "g2",
              name: "Vacation",
              priority: 2,
              targetAmount: 600,
              fundedAmount: 0,
              owedAmount: 0,
            }),
            makeGoal({
              id: "g3",
              name: "Already Funded",
              priority: 3,
              targetAmount: 500,
              fundedAmount: 500,
              owedAmount: 0,
            }),
          ]}
        />,
      );
      // No placeholders — funded sibling is hidden, unfunded sibling has concrete ETAs
      const placeholders = screen.queryAllByText(
        GOAL_SIBLING_PROJECTIONS_COPY.etaPlaceholder,
      );
      expect(placeholders.length).toBe(0);
      // Unfunded sibling still appears; funded sibling does not
      expect(screen.getByText("Vacation")).toBeDefined();
      expect(screen.queryByText("Already Funded")).toBeNull();
    });
  });

  describe("includes fully-funded purchased goal in the Was ETA denominator", () => {
    it("shows different Was and New ETAs when the purchased goal is fully funded", () => {
      // When the purchased goal is fully funded (the typical purchase-flow case),
      // it must still appear in the Was denominator so the Zipf share for siblings
      // is smaller pre-purchase than post-purchase. This produces a Was ETA that
      // is further out than the New ETA, demonstrating the benefit of the purchase.
      //
      // Setup: purchasedGoal (priority 1, fully funded), sibling (priority 2, needs $600).
      // Was denominator: [sibling(p=2), purchasedGoal(p=1)] → sibling gets 1/3 of allocation
      // New denominator: [sibling(p=2)] → sibling gets 100% of allocation
      // With $1200/month: Was monthly = $400 → ceil(600/400) = 2 months (Aug 2025)
      //                    New monthly = $1200 → ceil(600/1200) = 1 month (Jul 2025)
      const fullyFundedPurchasedGoal = makeGoal({
        id: "purchased",
        name: "Monitor",
        priority: 1,
        targetAmount: 1000,
        fundedAmount: 1000,
        owedAmount: 0,
      });
      render(
        <GoalSiblingProjections
          monthlyAllocation={1200}
          purchasedGoal={fullyFundedPurchasedGoal}
          referenceDate={referenceDate}
          siblingGoals={[
            makeGoal({
              id: "g2",
              name: "Vacation",
              priority: 2,
              targetAmount: 600,
              fundedAmount: 0,
              owedAmount: 0,
            }),
          ]}
        />,
      );
      // Both ETA columns should show concrete dates (not placeholders)
      const placeholders = screen.queryAllByText(
        GOAL_SIBLING_PROJECTIONS_COPY.etaPlaceholder,
      );
      expect(placeholders.length).toBe(0);

      // Was ETA = Aug 2025 (2 months out); New ETA = Jul 2025 (1 month out)
      // The month/year formatter uses { month: "short", year: "numeric" } locale "en-US".
      const wasEta = new Date(2025, 7, 1); // Aug 2025
      const newEta = new Date(2025, 6, 1); // Jul 2025
      const formatter = new Intl.DateTimeFormat("en-US", {
        month: "short",
        year: "numeric",
      });
      expect(screen.getByText(formatter.format(wasEta))).toBeDefined();
      expect(screen.getByText(formatter.format(newEta))).toBeDefined();
    });
  });

  describe("shows placeholder when monthly allocation is zero", () => {
    it("renders the placeholder in both ETA columns when allocation is 0", () => {
      render(
        <GoalSiblingProjections
          monthlyAllocation={0}
          purchasedGoal={purchasedGoal}
          referenceDate={referenceDate}
          siblingGoals={[makeGoal({ id: "g2", name: "Vacation", priority: 2 })]}
        />,
      );
      const placeholders = screen.queryAllByText(
        GOAL_SIBLING_PROJECTIONS_COPY.etaPlaceholder,
      );
      expect(placeholders.length).toBe(2);
    });
  });

  describe("hides the card when there are no sibling goals", () => {
    it("renders nothing when siblingGoals is empty", () => {
      render(
        <GoalSiblingProjections
          monthlyAllocation={500}
          purchasedGoal={purchasedGoal}
          referenceDate={referenceDate}
          siblingGoals={[]}
        />,
      );
      expect(
        screen.queryByText(GOAL_SIBLING_PROJECTIONS_COPY.title),
      ).toBeNull();
    });
  });

  describe("omits fully-funded sibling goals from the table", () => {
    it("does not render a row for a fully-funded sibling goal", () => {
      render(
        <GoalSiblingProjections
          monthlyAllocation={500}
          purchasedGoal={purchasedGoal}
          referenceDate={referenceDate}
          siblingGoals={[
            makeGoal({
              id: "g2",
              name: "Already Funded",
              targetAmount: 500,
              fundedAmount: 500,
              owedAmount: 0,
            }),
            makeGoal({ id: "g3", name: "Still Saving", priority: 2 }),
          ]}
        />,
      );
      // Funded sibling should not appear in the table
      expect(screen.queryByText("Already Funded")).toBeNull();
      // Unfunded sibling still appears
      expect(screen.getByText("Still Saving")).toBeDefined();
    });

    it("hides the whole card when all sibling goals are fully funded", () => {
      render(
        <GoalSiblingProjections
          monthlyAllocation={500}
          purchasedGoal={purchasedGoal}
          referenceDate={referenceDate}
          siblingGoals={[
            makeGoal({
              id: "g2",
              name: "Fully Funded Sibling",
              targetAmount: 500,
              fundedAmount: 500,
              owedAmount: 0,
            }),
          ]}
        />,
      );
      expect(
        screen.queryByText(GOAL_SIBLING_PROJECTIONS_COPY.title),
      ).toBeNull();
    });
  });

  describe("omits sibling goals that purchases have paid for", () => {
    it("does not render a row for a sibling whose purchases reached its target", () => {
      render(
        <GoalSiblingProjections
          monthlyAllocation={500}
          purchasedGoal={purchasedGoal}
          referenceDate={referenceDate}
          siblingGoals={[
            makeGoal({
              id: "g2",
              name: "Paid Off",
              targetAmount: 600,
              fundedAmount: 0,
              owedAmount: 0,
              purchases: [{ id: "p1", amount: 600, date: "2025-05-01" }],
            }),
            makeGoal({ id: "g3", name: "Still Saving", priority: 2 }),
          ]}
        />,
      );
      expect(screen.queryByText("Paid Off")).toBeNull();
    });
  });
});
