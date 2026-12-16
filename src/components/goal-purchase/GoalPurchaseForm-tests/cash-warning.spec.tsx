import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  GOAL_PURCHASE_FORM_COPY,
  GOAL_PURCHASE_WARNING_COPY,
} from "@/components/goal-purchase/copy";
import { GoalPurchaseForm } from "@/components/goal-purchase/GoalPurchaseForm";

afterEach(cleanup);

function renderForm(ledgerCashBalance: number) {
  render(
    <GoalPurchaseForm
      defaultAmount={4000}
      ledgerCashBalance={ledgerCashBalance}
      ledgerName="Travel"
      startBlank
      onSubmit={vi.fn()}
    />,
  );
}

function amountInput() {
  return screen.getByLabelText(GOAL_PURCHASE_FORM_COPY.amountLabel);
}

function enterAmount(amount: string) {
  fireEvent.change(amountInput(), { target: { value: amount } });
}

describe("GoalPurchaseForm — cash warning", () => {
  it("warns, naming the cash, when the purchase is more than the ledger's cash", () => {
    renderForm(1000);
    enterAmount("1200");
    expect(
      screen.getByText(GOAL_PURCHASE_WARNING_COPY.message("$1,000.00")),
    ).toBeDefined();
  });

  it("ties the warning to the amount input", () => {
    renderForm(1000);
    enterAmount("1200");
    const warningId = amountInput().getAttribute("aria-describedby") ?? "";
    expect(document.getElementById(warningId)?.textContent).toBe(
      GOAL_PURCHASE_WARNING_COPY.message("$1,000.00"),
    );
  });

  it("stays quiet for a purchase the cash covers, even when the goal needs more", () => {
    renderForm(1000);
    enterAmount("250");
    expect(document.getElementById("purchase-amount-warning")).toBeNull();
  });

  it("stays quiet for a purchase of exactly the ledger's cash", () => {
    renderForm(1000);
    enterAmount("1000");
    expect(document.getElementById("purchase-amount-warning")).toBeNull();
  });

  it("counts an overspent ledger as having no cash", () => {
    renderForm(-50);
    enterAmount("10");
    expect(
      screen.getByText(GOAL_PURCHASE_WARNING_COPY.message("$0.00")),
    ).toBeDefined();
  });

  it("stays quiet for a zero amount on an overspent ledger", () => {
    renderForm(-50);
    enterAmount("0");
    expect(document.getElementById("purchase-amount-warning")).toBeNull();
  });

  it("stays quiet before an amount is entered", () => {
    renderForm(0);
    expect(document.getElementById("purchase-amount-warning")).toBeNull();
  });
});
