import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PAGE_BREADCRUMB_COPY } from "@/components/breadcrumb/PageBreadcrumb";
import { GOAL_PURCHASE_VIEW_COPY } from "@/components/goal-purchase/copy";
import { GoalPurchaseView } from "@/components/goal-purchase/GoalPurchaseView";
import {
  makeGoal,
  referenceDate,
} from "@/components/goal-purchase/GoalPurchaseView-tests/fixtures";

afterEach(cleanup);

describe("GoalPurchaseView — header", () => {
  it("links back to /goals", () => {
    render(
      <GoalPurchaseView
        goal={makeGoal()}
        ledgerCashBalance={10000}
        ledgerName="Tech Fund"
        ledgers={[]}
        purchaseEntries={{}}
        monthlyAllocation={500}
        referenceDate={referenceDate}
        siblingGoals={[]}
        onClose={vi.fn()}
        onDeletePurchase={vi.fn()}
        onEditGoal={vi.fn()}
        onEditPurchase={vi.fn()}
        onKindChange={vi.fn()}
        onReopen={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );
    const link = screen.getByRole("link", {
      name: PAGE_BREADCRUMB_COPY.backLabel(
        GOAL_PURCHASE_VIEW_COPY.breadcrumbParent,
      ),
    });
    expect(link.getAttribute("href")).toBe("/goals");
  });

  it("ends the breadcrumb with the goal's name", () => {
    render(
      <GoalPurchaseView
        goal={makeGoal({ name: "New Laptop" })}
        ledgerCashBalance={10000}
        ledgerName="Tech Fund"
        ledgers={[]}
        purchaseEntries={{}}
        monthlyAllocation={500}
        referenceDate={referenceDate}
        siblingGoals={[]}
        onClose={vi.fn()}
        onDeletePurchase={vi.fn()}
        onEditGoal={vi.fn()}
        onEditPurchase={vi.fn()}
        onKindChange={vi.fn()}
        onReopen={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );
    const nav = screen.getByRole("navigation", {
      name: PAGE_BREADCRUMB_COPY.navLabel,
    });
    expect(nav.textContent).toBe(
      `${PAGE_BREADCRUMB_COPY.dashboard} / ${GOAL_PURCHASE_VIEW_COPY.breadcrumbParent} / New Laptop`,
    );
  });

  describe("renders the goal name in the header", () => {
    it("shows the goal name alongside the header prefix", () => {
      render(
        <GoalPurchaseView
          goal={makeGoal({ name: "New Laptop" })}
          ledgerCashBalance={10000}
          ledgerName="Tech Fund"
          ledgers={[]}
          purchaseEntries={{}}
          monthlyAllocation={500}
          referenceDate={referenceDate}
          siblingGoals={[]}
          onClose={vi.fn()}
          onDeletePurchase={vi.fn()}
          onEditGoal={vi.fn()}
          onEditPurchase={vi.fn()}
          onKindChange={vi.fn()}
          onReopen={vi.fn()}
          onSubmit={vi.fn()}
        />,
      );
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
        `${GOAL_PURCHASE_VIEW_COPY.headerPrefix} · New Laptop`,
      );
    });
  });

  describe("renders the ledger name and target in the summary line", () => {
    it("shows the ledger name and target in the summary line", () => {
      render(
        <GoalPurchaseView
          goal={makeGoal({ targetAmount: 10000 })}
          ledgerCashBalance={20000}
          ledgerName="Primary"
          ledgers={[]}
          purchaseEntries={{}}
          monthlyAllocation={500}
          referenceDate={referenceDate}
          siblingGoals={[]}
          onClose={vi.fn()}
          onDeletePurchase={vi.fn()}
          onEditGoal={vi.fn()}
          onEditPurchase={vi.fn()}
          onKindChange={vi.fn()}
          onReopen={vi.fn()}
          onSubmit={vi.fn()}
        />,
      );
      expect(
        screen.getByText(
          GOAL_PURCHASE_VIEW_COPY.headerSummary("Primary", "$10,000.00"),
        ),
      ).toBeDefined();
    });
  });
});
