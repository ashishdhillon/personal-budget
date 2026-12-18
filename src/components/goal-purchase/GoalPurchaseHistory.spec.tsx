import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  GOAL_PURCHASE_HISTORY_COPY,
  GOAL_PURCHASE_ROW_COPY as COPY,
} from "@/components/goal-purchase/copy";
import { GoalPurchaseHistory } from "@/components/goal-purchase/GoalPurchaseHistory";
import { LEDGER_TRANSACTION_LIST_COPY } from "@/components/ledger-transactions";
import { EDIT_TRANSACTION_DIALOG_COPY } from "@/components/ledger-transactions/EditTransactionDialog.copy";
import type { GoalProgress } from "@/lib/goal-progress";

afterEach(cleanup);

const PROGRESS: GoalProgress = {
  coveredAmount: 500,
  fundedAvailable: 100,
  fundedPercent: 16,
  isFullySpent: false,
  leftToFund: 2500,
  leftToSpend: 2600,
  owedAmount: 0,
  overTargetAmount: 0,
  remainingTarget: 2600,
  spentAmount: 400,
  standing: "funding",
};

function renderHistory({
  isReadOnly = false,
  onEditPurchase = vi.fn().mockResolvedValue(undefined),
  onDeletePurchase = vi.fn().mockResolvedValue(undefined),
} = {}) {
  render(
    <GoalPurchaseHistory
      goalName="Vacation"
      isReadOnly={isReadOnly}
      ledgerCashBalance={5000}
      progress={PROGRESS}
      purchaseEntries={{
        "tx-1": {
          amount: 400,
          date: "2026-03-09",
          description: "Airfare",
          notes: "Seat 14A",
        },
      }}
      purchases={[
        { id: "p1", amount: 400, date: "2026-03-09", transactionId: "tx-1" },
      ]}
      onDeletePurchase={onDeletePurchase}
      onEditPurchase={onEditPurchase}
    />,
  );
  return { onDeletePurchase, onEditPurchase };
}

describe("GoalPurchaseHistory — editing a purchase", () => {
  it("opens the edit dialog on the expense's amount", () => {
    renderHistory();
    fireEvent.click(
      screen.getByRole("button", { name: COPY.editButtonLabel("Airfare") }),
    );
    expect(
      screen.getByLabelText<HTMLInputElement>(
        EDIT_TRANSACTION_DIALOG_COPY.amountLabel,
      ).value,
    ).toBe("400");
  });

  it("saves the edit to the purchase's expense", async () => {
    const { onEditPurchase } = renderHistory();
    fireEvent.click(
      screen.getByRole("button", { name: COPY.editButtonLabel("Airfare") }),
    );
    fireEvent.change(
      screen.getByLabelText(EDIT_TRANSACTION_DIALOG_COPY.amountLabel),
      { target: { value: "450" } },
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: EDIT_TRANSACTION_DIALOG_COPY.submitButton,
      }),
    );
    await vi.waitFor(() => {
      expect(onEditPurchase).toHaveBeenCalledWith("tx-1", {
        date: "2026-03-09",
        amount: 450,
        description: "Airfare",
        notes: "Seat 14A",
      });
    });
  });
});

describe("GoalPurchaseHistory — deleting a purchase", () => {
  it("offers no edit or delete when read-only", () => {
    renderHistory({ isReadOnly: true });
    expect(
      screen.queryByRole("button", { name: COPY.editButtonLabel("Airfare") }),
    ).toBeNull();
  });

  it("asks before deleting, naming the goal", () => {
    renderHistory();
    fireEvent.click(
      screen.getByRole("button", { name: COPY.deleteButtonLabel("Airfare") }),
    );
    expect(
      screen.getByText(
        LEDGER_TRANSACTION_LIST_COPY.deleteGoalPurchaseDescription("Vacation"),
      ),
    ).toBeDefined();
  });

  it("deletes the purchase's expense once confirmed", () => {
    const { onDeletePurchase } = renderHistory();
    fireEvent.click(
      screen.getByRole("button", { name: COPY.deleteButtonLabel("Airfare") }),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: LEDGER_TRANSACTION_LIST_COPY.deleteConfirmButton,
      }),
    );
    expect(onDeletePurchase).toHaveBeenCalledWith("tx-1");
  });
});

describe("GoalPurchaseHistory — failures", () => {
  it("keeps the edit dialog open when saving fails", async () => {
    renderHistory({ onEditPurchase: vi.fn().mockRejectedValue(new Error()) });
    fireEvent.click(
      screen.getByRole("button", { name: COPY.editButtonLabel("Airfare") }),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: EDIT_TRANSACTION_DIALOG_COPY.submitButton,
      }),
    );
    expect(
      await screen.findByText(EDIT_TRANSACTION_DIALOG_COPY.submitError),
    ).toBeDefined();
  });

  it("says when a delete fails", async () => {
    renderHistory({ onDeletePurchase: vi.fn().mockRejectedValue(new Error()) });
    fireEvent.click(
      screen.getByRole("button", { name: COPY.deleteButtonLabel("Airfare") }),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: LEDGER_TRANSACTION_LIST_COPY.deleteConfirmButton,
      }),
    );
    expect(
      await screen.findByText(GOAL_PURCHASE_HISTORY_COPY.deleteError),
    ).toBeDefined();
  });

  it("clears a failed delete's error once an edit saves", async () => {
    renderHistory({ onDeletePurchase: vi.fn().mockRejectedValue(new Error()) });
    fireEvent.click(
      screen.getByRole("button", { name: COPY.deleteButtonLabel("Airfare") }),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: LEDGER_TRANSACTION_LIST_COPY.deleteConfirmButton,
      }),
    );
    await screen.findByText(GOAL_PURCHASE_HISTORY_COPY.deleteError);
    fireEvent.click(
      screen.getByRole("button", { name: COPY.editButtonLabel("Airfare") }),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: EDIT_TRANSACTION_DIALOG_COPY.submitButton,
      }),
    );
    await vi.waitFor(() => {
      expect(
        screen.queryByText(GOAL_PURCHASE_HISTORY_COPY.deleteError),
      ).toBeNull();
    });
  });
});
