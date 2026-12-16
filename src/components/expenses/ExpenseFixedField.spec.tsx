import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ExpenseFixedField } from "@/components/expenses/ExpenseFixedField";
import { EXPENSE_FIXED_FIELD_COPY } from "@/components/expenses/ExpenseFixedField.copy";

afterEach(cleanup);

function checkbox() {
  return screen.getByLabelText<HTMLInputElement>(
    EXPENSE_FIXED_FIELD_COPY.label,
  );
}

describe("ExpenseFixedField", () => {
  it.each([true, false])("shows whether the amount is fixed: %s", (isFixed) => {
    render(<ExpenseFixedField isFixed={isFixed} onIsFixedChange={vi.fn()} />);
    expect(checkbox().checked).toBe(isFixed);
  });

  it.each([
    ["a fixed expense", true, false, EXPENSE_FIXED_FIELD_COPY.hintFixed],
    ["a varying expense", false, false, EXPENSE_FIXED_FIELD_COPY.hintVaries],
    ["an expense on a card", true, true, EXPENSE_FIXED_FIELD_COPY.hintOnCard],
  ])("explains the setting for %s", (_name, isFixed, isOnCard, hint) => {
    render(
      <ExpenseFixedField
        isFixed={isFixed}
        isOnCard={isOnCard}
        onIsFixedChange={vi.fn()}
      />,
    );
    expect(screen.getByText(hint)).toBeDefined();
  });

  it.each([true, false])("reports a change from %s", (isFixed) => {
    const onIsFixedChange = vi.fn();
    render(
      <ExpenseFixedField isFixed={isFixed} onIsFixedChange={onIsFixedChange} />,
    );
    fireEvent.click(checkbox());
    expect(onIsFixedChange).toHaveBeenCalledExactlyOnceWith(!isFixed);
  });
});
