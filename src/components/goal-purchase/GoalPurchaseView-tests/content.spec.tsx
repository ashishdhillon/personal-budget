import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  CLOSE_GOAL_DIALOG_COPY,
  GOAL_PURCHASE_FORM_COPY,
  GOAL_PURCHASE_SUMMARY_COPY,
  GOAL_PURCHASE_WARNING_COPY,
} from "@/components/goal-purchase/copy";
import { GoalPurchaseView } from "@/components/goal-purchase/GoalPurchaseView";
import {
  makeGoal,
  referenceDate,
} from "@/components/goal-purchase/GoalPurchaseView-tests/fixtures";
import { EDIT_SAVINGS_GOAL_DIALOG_COPY } from "@/components/savings-goals";

afterEach(cleanup);

describe("GoalPurchaseView — panels", () => {
  describe("renders the warning panel", () => {
    it("shows the cash warning when the pre-filled purchase exceeds the ledger's cash", () => {
      render(
        <GoalPurchaseView
          goal={makeGoal({ targetAmount: 5000 })}
          ledgerCashBalance={0}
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
        screen.getByText(GOAL_PURCHASE_WARNING_COPY.message("$0.00")),
      ).toBeDefined();
    });

    it("hides the cash warning when the ledger's cash covers the pre-filled purchase", () => {
      render(
        <GoalPurchaseView
          goal={makeGoal({ targetAmount: 5000 })}
          ledgerCashBalance={5000}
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
      expect(document.getElementById("purchase-amount-warning")).toBeNull();
    });
  });

  describe("renders the sibling projections panel", () => {
    it("shows the sibling goals section title", () => {
      render(
        <GoalPurchaseView
          goal={makeGoal()}
          ledgerCashBalance={10000}
          ledgerName="Primary"
          ledgers={[]}
          purchaseEntries={{}}
          monthlyAllocation={500}
          referenceDate={referenceDate}
          siblingGoals={[makeGoal({ id: "g2", name: "Vacation" })]}
          onClose={vi.fn()}
          onDeletePurchase={vi.fn()}
          onEditGoal={vi.fn()}
          onEditPurchase={vi.fn()}
          onKindChange={vi.fn()}
          onReopen={vi.fn()}
          onSubmit={vi.fn()}
        />,
      );
      expect(screen.getByText(/Sibling Goals/i)).toBeDefined();
    });

    it("leaves the panel out when the ledger has no other open goals", () => {
      render(
        <GoalPurchaseView
          goal={makeGoal()}
          ledgerCashBalance={10000}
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
      expect(screen.queryByText(/Sibling Goals/i)).toBeNull();
    });
  });
});

const partlySpentGoal = makeGoal({
  kind: "multi",
  targetAmount: 3000,
  fundedAmount: 2500,
  owedAmount: 0,
  purchases: [
    { id: "p1", amount: 2500, date: "2026-03-09", transactionId: "t" },
  ],
});

function renderPartlySpent(ledgerCashBalance = 1000) {
  render(
    <GoalPurchaseView
      goal={partlySpentGoal}
      ledgerCashBalance={ledgerCashBalance}
      ledgerName="Travel"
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
}

describe("GoalPurchaseView — a partly bought goal", () => {
  it("hides the cash warning when the ledger's cash covers the pre-filled purchase", () => {
    renderPartlySpent(1000);
    expect(document.getElementById("purchase-amount-warning")).toBeNull();
  });

  it("pre-fills the form with what is left to spend", () => {
    renderPartlySpent();
    expect(
      screen.getByLabelText<HTMLInputElement>(
        GOAL_PURCHASE_FORM_COPY.amountLabel,
      ).value,
    ).toBe("500");
  });

  it("shows what has been spent", () => {
    renderPartlySpent();
    expect(
      screen.getByText(GOAL_PURCHASE_SUMMARY_COPY.spentLabel).nextElementSibling
        ?.textContent,
    ).toBe("$2,500.00");
  });

  it("offers to edit the goal", () => {
    renderPartlySpent();
    expect(
      screen.getByRole("button", {
        name: EDIT_SAVINGS_GOAL_DIALOG_COPY.editGoalButton,
      }),
    ).toBeDefined();
  });

  it("offers to close the goal", () => {
    renderPartlySpent();
    expect(
      screen.getByRole("button", {
        name: CLOSE_GOAL_DIALOG_COPY.triggerButton,
      }),
    ).toBeDefined();
  });
});

describe("GoalPurchaseView — after a purchase is recorded", () => {
  it("starts a blank form once the purchase is saved", async () => {
    render(
      <GoalPurchaseView
        goal={partlySpentGoal}
        ledgerCashBalance={1000}
        ledgerName="Travel"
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
        onSubmit={vi.fn().mockResolvedValue(undefined)}
      />,
    );
    const amountField = (): HTMLInputElement =>
      screen.getByLabelText<HTMLInputElement>(
        GOAL_PURCHASE_FORM_COPY.amountLabel,
      );
    fireEvent.change(amountField(), { target: { value: "120" } });
    fireEvent.click(
      screen.getByRole("button", {
        name: GOAL_PURCHASE_FORM_COPY.submitButton,
      }),
    );
    await vi.waitFor(() => {
      expect(amountField().value).toBe("");
    });
  });

  it("keeps the entered amount when the save fails", async () => {
    render(
      <GoalPurchaseView
        goal={partlySpentGoal}
        ledgerCashBalance={1000}
        ledgerName="Travel"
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
        onSubmit={vi.fn().mockRejectedValue(new Error("offline"))}
      />,
    );
    const amountField = (): HTMLInputElement =>
      screen.getByLabelText<HTMLInputElement>(
        GOAL_PURCHASE_FORM_COPY.amountLabel,
      );
    fireEvent.change(amountField(), { target: { value: "120" } });
    fireEvent.click(
      screen.getByRole("button", {
        name: GOAL_PURCHASE_FORM_COPY.submitButton,
      }),
    );
    await screen.findByText(GOAL_PURCHASE_FORM_COPY.submitError);
    expect(amountField().value).toBe("120");
  });
});
