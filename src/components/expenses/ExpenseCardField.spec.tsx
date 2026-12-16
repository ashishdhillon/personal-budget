import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  ExpenseCardField,
  type ExpenseCardFieldProps,
} from "@/components/expenses/ExpenseCardField";
import { EXPENSE_CARD_FIELD_COPY as COPY } from "@/components/expenses/ExpenseCardField.copy";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";

afterEach(cleanup);

function renderField(props: Partial<ExpenseCardFieldProps> = {}) {
  render(
    <ExpenseCardField
      cardId={undefined}
      cards={[{ id: "rewards", name: "Rewards Card" }]}
      onCardIdChange={vi.fn()}
      {...props}
    />,
  );
}

function makeExpense(type: ReconciliationExpenseType, cardId?: string) {
  return { cardId, id: "e1", name: "Gym", type, typicalAmount: 40 };
}

describe("ExpenseCardField", () => {
  it("is hidden when there are no cards", () => {
    renderField({ cards: [] });
    expect(screen.queryByLabelText(COPY.label)).toBeNull();
  });

  it("reports no card as undefined", () => {
    const onCardIdChange = vi.fn();
    renderField({ cardId: "rewards", onCardIdChange });
    fireEvent.change(screen.getByLabelText(COPY.label), {
      target: { value: "" },
    });
    expect(onCardIdChange).toHaveBeenCalledExactlyOnceWith(undefined);
  });

  it("says so when the cards haven't loaded", () => {
    renderField({ cards: undefined });
    expect(screen.getByRole("status").textContent).toBe(COPY.cardsNotLoaded);
  });

  it("explains how to charge an older expense to a card not added yet", () => {
    renderField({
      cards: [],
      expense: makeExpense(ReconciliationExpenseType.NotSetAside),
    });
    expect(screen.getByText(COPY.addCardFirst)).toBeDefined();
  });

  it.each([
    ReconciliationExpenseType.NotSetAside,
    ReconciliationExpenseType.RunningBalance,
  ] as const)("warns that saving changes a %s expense", (type) => {
    renderField({ expense: makeExpense(type) });
    expect(screen.getByText(COPY.replacedTypeNotes[type])).toBeDefined();
  });

  it("does not warn about an expense already charged to a card", () => {
    renderField({
      cardId: "rewards",
      expense: makeExpense(ReconciliationExpenseType.NotSetAside, "rewards"),
    });
    expect(
      screen.queryByText(
        COPY.replacedTypeNotes[ReconciliationExpenseType.NotSetAside],
      ),
    ).toBeNull();
  });
});
