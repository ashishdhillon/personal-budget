import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GOAL_PURCHASE_FORM_COPY as COPY } from "../copy";
import { GoalPurchaseForm } from "../GoalPurchaseForm";

afterEach(cleanup);

function renderForm(onSubmit = vi.fn().mockResolvedValue(undefined)) {
  render(
    <GoalPurchaseForm
      ledgerCashBalance={10000}
      ledgerName="Travel"
      defaultAmount={640}
      onSubmit={onSubmit}
    />,
  );
  return onSubmit;
}

function enterAmount(amount: string) {
  fireEvent.change(screen.getByLabelText(COPY.amountLabel), {
    target: { value: amount },
  });
}

function finalPurchaseBox(): HTMLInputElement {
  return screen.getByLabelText<HTMLInputElement>(COPY.finalPurchaseLabel);
}

describe("GoalPurchaseForm — final purchase", () => {
  it("is ticked when the amount pays what is left", () => {
    renderForm();
    expect(finalPurchaseBox().checked).toBe(true);
  });

  it("is not ticked when the amount pays only part of what is left", () => {
    renderForm();
    enterAmount("200");
    expect(finalPurchaseBox().checked).toBe(false);
  });

  it("keeps the user's choice when the amount changes", () => {
    renderForm();
    fireEvent.click(finalPurchaseBox());
    enterAmount("700");
    expect(finalPurchaseBox().checked).toBe(false);
  });

  it("keeps the goal open for a partial purchase", async () => {
    const onSubmit = renderForm();
    enterAmount("200");
    fireEvent.click(screen.getByRole("button", { name: COPY.submitButton }));
    await vi.waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ isFinalPurchase: false }),
      );
    });
  });

  it("closes the goal with a final purchase", async () => {
    const onSubmit = renderForm();
    fireEvent.click(
      screen.getByRole("button", { name: COPY.submitFinalButton }),
    );
    await vi.waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ isFinalPurchase: true }),
      );
    });
  });

  it("explains that the goal stays open", () => {
    renderForm();
    enterAmount("200");
    expect(screen.getByText(COPY.partialPurchaseHint)).toBeDefined();
  });

  it("explains that a final purchase closes the goal", () => {
    renderForm();
    expect(screen.getByText(COPY.finalPurchaseHint)).toBeDefined();
  });
});

describe("GoalPurchaseForm — default amount", () => {
  it("pre-fills what is left to spend", () => {
    renderForm();
    expect(
      screen.getByLabelText<HTMLInputElement>(COPY.amountLabel).value,
    ).toBe("640");
  });

  it("leaves the amount empty when nothing is left to spend", () => {
    render(
      <GoalPurchaseForm
        ledgerCashBalance={10000}
        ledgerName="Travel"
        defaultAmount={0}
        onSubmit={vi.fn()}
      />,
    );
    expect(
      screen.getByLabelText<HTMLInputElement>(COPY.amountLabel).value,
    ).toBe("");
  });

  it("leaves the amount empty when asked to start blank", () => {
    render(
      <GoalPurchaseForm
        ledgerCashBalance={10000}
        ledgerName="Travel"
        defaultAmount={640}
        startBlank
        onSubmit={vi.fn()}
      />,
    );
    expect(
      screen.getByLabelText<HTMLInputElement>(COPY.amountLabel).value,
    ).toBe("");
  });

  it("leaves the goal open when asked to start blank", () => {
    render(
      <GoalPurchaseForm
        ledgerCashBalance={10000}
        ledgerName="Travel"
        defaultAmount={640}
        startBlank
        onSubmit={vi.fn()}
      />,
    );
    expect(finalPurchaseBox().checked).toBe(false);
  });

  it("ticks the final purchase when a blank form is given what is left", () => {
    render(
      <GoalPurchaseForm
        ledgerCashBalance={10000}
        ledgerName="Travel"
        defaultAmount={640}
        startBlank
        onSubmit={vi.fn()}
      />,
    );
    enterAmount("640");
    expect(finalPurchaseBox().checked).toBe(true);
  });
});
