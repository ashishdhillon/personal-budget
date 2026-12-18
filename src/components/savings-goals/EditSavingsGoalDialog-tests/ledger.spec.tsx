import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  EDIT_SAVINGS_GOAL_DIALOG_COPY as COPY,
  GOAL_LEDGER_FIELD_COPY,
} from "@/components/savings-goals/copy";
import { EditSavingsGoalDialog } from "@/components/savings-goals/EditSavingsGoalDialog";
import type { FundedSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import { UnreadableLedgerError } from "@/lib/unreadable-ledger-error";

afterEach(cleanup);

const LEDGERS = [
  { id: "ledger-1", name: "Emergency Fund" },
  { id: "ledger-2", name: "Travel" },
];

function makeGoal(
  overrides: Partial<FundedSavingsGoal> = {},
): FundedSavingsGoal {
  return {
    id: "goal-1",
    ledgerId: "ledger-1",
    name: "Vacation",
    targetAmount: 3000,
    fundedAmount: 500,
    owedAmount: 0,
    priority: 1,
    kind: "multi",
    purchases: [],
    closedPeriods: [],
    ...overrides,
  };
}

function openDialog(goal: FundedSavingsGoal, withLedgers = true) {
  const onSave = vi.fn().mockResolvedValue(undefined);
  render(
    <EditSavingsGoalDialog
      goal={goal}
      ledgers={withLedgers ? LEDGERS : undefined}
      showTriggerLabel
      onSave={onSave}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: COPY.editGoalButton }));
  return onSave;
}

function ledgerSelect(): HTMLSelectElement {
  return screen.getByLabelText<HTMLSelectElement>(GOAL_LEDGER_FIELD_COPY.label);
}

describe("EditSavingsGoalDialog — ledger", () => {
  it("starts on the goal's own ledger", () => {
    openDialog(makeGoal({ ledgerId: "ledger-2" }));
    expect(ledgerSelect().value).toBe("ledger-2");
  });

  it("saves the chosen ledger", async () => {
    const onSave = openDialog(makeGoal());
    fireEvent.change(ledgerSelect(), { target: { value: "ledger-2" } });
    fireEvent.click(screen.getByRole("button", { name: COPY.saveButton }));
    await vi.waitFor(() => {
      expect(onSave).toHaveBeenCalledWith("goal-1", {
        name: "Vacation",
        targetAmount: 3000,
        ledgerId: "ledger-2",
      });
    });
  });

  it("says why a goal can't leave a ledger with an unreadable record", async () => {
    const onSave = openDialog(makeGoal());
    onSave.mockRejectedValue(new UnreadableLedgerError("ledger-1"));
    fireEvent.change(ledgerSelect(), { target: { value: "ledger-2" } });
    fireEvent.click(screen.getByRole("button", { name: COPY.saveButton }));
    expect((await screen.findByRole("alert")).textContent).toBe(
      COPY.unreadableLedgerError,
    );
  });

  it("locks the ledger of a goal with purchases", () => {
    openDialog(
      makeGoal({
        purchases: [{ id: "p1", amount: 400, date: "2026-03-09" }],
      }),
    );
    expect(ledgerSelect().disabled).toBe(true);
  });

  it("explains why a goal with purchases can't move", () => {
    openDialog(
      makeGoal({
        purchases: [{ id: "p1", amount: 400, date: "2026-03-09" }],
      }),
    );
    expect(screen.getByText(GOAL_LEDGER_FIELD_COPY.lockedHint)).toBeDefined();
  });

  it("has no ledger field when no ledgers are given", () => {
    openDialog(makeGoal(), false);
    expect(screen.queryByLabelText(GOAL_LEDGER_FIELD_COPY.label)).toBeNull();
  });
});
