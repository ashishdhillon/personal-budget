import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GOAL_PURCHASE_FORM_COPY } from "@/components/goal-purchase/copy";
import { GoalPurchaseForm } from "@/components/goal-purchase/GoalPurchaseForm";

afterEach(cleanup);

function renderForm(defaultAmount: number, startBlank = false) {
  const form = (amount: number) => (
    <GoalPurchaseForm
      defaultAmount={amount}
      ledgerCashBalance={10000}
      ledgerName="Primary"
      startBlank={startBlank}
      onSubmit={vi.fn()}
    />
  );
  const { rerender } = render(form(defaultAmount));
  return {
    amountField: () =>
      screen.getByLabelText<HTMLInputElement>(
        GOAL_PURCHASE_FORM_COPY.amountLabel,
      ),
    changeDefault: (amount: number) => {
      rerender(form(amount));
    },
  };
}

describe("GoalPurchaseForm — pre-filled amount", () => {
  it("pre-fills what is left to spend", () => {
    const { amountField } = renderForm(640);
    expect(amountField().value).toBe("640");
  });

  it("leaves the amount empty when nothing is left to spend", () => {
    const { amountField } = renderForm(0);
    expect(amountField().value).toBe("");
  });

  it("leaves the amount empty when asked to start blank", () => {
    const { amountField } = renderForm(640, true);
    expect(amountField().value).toBe("");
  });

  it("follows what is left of the goal until the user types", () => {
    const { amountField, changeDefault } = renderForm(2550);
    changeDefault(3050);
    expect(amountField().value).toBe("3050");
  });

  it("keeps the user's own amount when what is left changes", () => {
    const { amountField, changeDefault } = renderForm(2550);
    fireEvent.change(amountField(), { target: { value: "1200" } });
    changeDefault(3050);
    expect(amountField().value).toBe("1200");
  });

  it("keeps a field the user cleared empty when what is left changes", () => {
    const { amountField, changeDefault } = renderForm(2550);
    fireEvent.change(amountField(), { target: { value: "" } });
    changeDefault(3050);
    expect(amountField().value).toBe("");
  });

  it("stays blank after a purchase when what is left changes", () => {
    const { amountField, changeDefault } = renderForm(2550, true);
    changeDefault(3050);
    expect(amountField().value).toBe("");
  });
});
