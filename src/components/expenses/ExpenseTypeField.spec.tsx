import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";

import { EXPENSE_TYPE_COPY } from "./ExpenseType.copy";
import { ExpenseTypeField } from "./ExpenseTypeField";

afterEach(cleanup);

const OPTIONS = [
  ReconciliationExpenseType.StatementBalance,
  ReconciliationExpenseType.RunningBalance,
  ReconciliationExpenseType.NotSetAside,
];

function getOption(option: ReconciliationExpenseType) {
  return screen.getByRole("button", { name: EXPENSE_TYPE_COPY.labels[option] });
}

describe("ExpenseTypeField", () => {
  it("offers every type, in order", () => {
    render(
      <ExpenseTypeField
        type={ReconciliationExpenseType.StatementBalance}
        onTypeChange={vi.fn()}
      />,
    );
    expect(
      screen.getAllByRole("button").map((button) => button.textContent),
    ).toEqual(OPTIONS.map((option) => EXPENSE_TYPE_COPY.labels[option]));
  });
});

describe.each(OPTIONS)("ExpenseTypeField — %s", (option) => {
  it("describes the option with its hint", () => {
    render(<ExpenseTypeField type={option} onTypeChange={vi.fn()} />);
    const hintId = getOption(option).getAttribute("aria-describedby") ?? "";
    expect(document.getElementById(hintId)?.textContent).toBe(
      EXPENSE_TYPE_COPY.hints[option],
    );
  });

  it("marks only the current type as pressed", () => {
    render(<ExpenseTypeField type={option} onTypeChange={vi.fn()} />);
    expect(
      OPTIONS.filter(
        (value) => getOption(value).getAttribute("aria-pressed") === "true",
      ),
    ).toEqual([option]);
  });

  it("calls onTypeChange with the clicked type", () => {
    const onTypeChange = vi.fn();
    const other = OPTIONS.find((value) => value !== option) ?? option;
    render(<ExpenseTypeField type={other} onTypeChange={onTypeChange} />);
    fireEvent.click(getOption(option));
    expect(onTypeChange).toHaveBeenCalledExactlyOnceWith(option);
  });
});
