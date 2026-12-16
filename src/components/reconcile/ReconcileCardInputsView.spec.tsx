import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ReconcileCardInputsView } from "@/components/reconcile/ReconcileCardInputsView";
import { RECONCILE_CARD_INPUTS_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileCardInputsView.copy";

afterEach(cleanup);

function renderView(onCardBalancesChange = vi.fn()) {
  render(
    <ReconcileCardInputsView
      cardBalances={{ visa: { statementBalance: 500 } }}
      cards={[{ id: "visa", name: "Visa" }]}
      onCardBalancesChange={onCardBalancesChange}
    />,
  );
  return onCardBalancesChange;
}

describe("ReconcileCardInputsView", () => {
  it("explains how the balances count", () => {
    renderView();
    expect(screen.getByText(COPY.hint)).toBeDefined();
  });

  it("shows the entered balance", () => {
    renderView();
    expect(
      screen.getByLabelText<HTMLInputElement>(
        COPY.statementBalanceAriaLabel("Visa"),
      ).value,
    ).toBe("500");
  });

  it("keeps the other balance when one is entered", () => {
    const onCardBalancesChange = renderView();
    fireEvent.change(
      screen.getByLabelText(COPY.totalBalanceAriaLabel("Visa")),
      { target: { value: "720.5" } },
    );
    expect(onCardBalancesChange).toHaveBeenCalledExactlyOnceWith("visa", {
      statementBalance: 500,
      totalBalance: 720.5,
    });
  });

  it("reports a cleared balance as undefined", () => {
    const onCardBalancesChange = renderView();
    fireEvent.change(
      screen.getByLabelText(COPY.statementBalanceAriaLabel("Visa")),
      { target: { value: "" } },
    );
    expect(onCardBalancesChange).toHaveBeenCalledExactlyOnceWith("visa", {
      statementBalance: undefined,
    });
  });

  it("steps a balance by a cent", () => {
    renderView();
    expect(
      screen.getByLabelText<HTMLInputElement>(
        COPY.statementBalanceAriaLabel("Visa"),
      ).step,
    ).toBe("0.01");
  });
});
