import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GOAL_PURCHASE_FORM_COPY as COPY } from "@/components/goal-purchase/copy";
import { GoalPurchaseForm } from "@/components/goal-purchase/GoalPurchaseForm";

afterEach(cleanup);

const CANCELLED = {
  amount: 145,
  date: "2026-02-21",
  description: "Front row",
  notes: "Gate B",
};

function renderForm() {
  const form = (defaultAmount: number) => (
    <GoalPurchaseForm
      defaultAmount={defaultAmount}
      initial={CANCELLED}
      ledgerCashBalance={10000}
      ledgerName="Fun"
      startBlank
      onSubmit={vi.fn()}
    />
  );
  const { rerender } = render(form(150));
  return {
    field: (label: string) =>
      screen.getByLabelText<HTMLInputElement | HTMLTextAreaElement>(label),
    changeDefault: (amount: number) => {
      rerender(form(amount));
    },
  };
}

describe("GoalPurchaseForm — filled with a purchase", () => {
  it("fills the amount, even over a blank start", () => {
    const { field } = renderForm();
    expect(field(COPY.amountLabel).value).toBe("145");
  });

  it("fills the date", () => {
    const { field } = renderForm();
    expect(field(COPY.dateLabel).value).toBe("2026-02-21");
  });

  it("fills the summary", () => {
    const { field } = renderForm();
    expect(field(COPY.summaryLabel).value).toBe("Front row");
  });

  it("fills the notes", () => {
    const { field } = renderForm();
    expect(field(COPY.notesLabel).value).toBe("Gate B");
  });

  it("keeps the filled amount when what is left changes", () => {
    const { field, changeDefault } = renderForm();
    changeDefault(300);
    expect(field(COPY.amountLabel).value).toBe("145");
  });
});
