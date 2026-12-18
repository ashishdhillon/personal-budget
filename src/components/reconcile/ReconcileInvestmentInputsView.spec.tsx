import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CURRENCY_INPUT_COPY } from "@/components/currency-input/CurrencyInput.copy";
import { ReconcileInvestmentInputsView } from "@/components/reconcile/ReconcileInvestmentInputsView";
import { RECONCILE_INVESTMENT_INPUTS_VIEW_COPY } from "@/components/reconcile/ReconcileInvestmentInputsView.copy";

afterEach(cleanup);

const holdings = [{ id: "h1", name: "Total market", targetPercent: 60 }];

describe("ReconcileInvestmentInputsView", () => {
  it("doesn't ask for holdings when the only one couldn't be read", () => {
    render(
      <ReconcileInvestmentInputsView
        alreadyInvested={undefined}
        hasUnreadableHolding
        holdingBalances={{}}
        holdings={[]}
        onAlreadyInvestedChange={() => undefined}
        onHoldingBalanceChange={() => undefined}
      />,
    );
    expect(
      screen.queryByText(RECONCILE_INVESTMENT_INPUTS_VIEW_COPY.emptyState),
    ).toBeNull();
  });

  it("shows a $ beside the already-invested input", () => {
    render(
      <ReconcileInvestmentInputsView
        alreadyInvested={undefined}
        holdingBalances={{}}
        holdings={holdings}
        onAlreadyInvestedChange={() => undefined}
        onHoldingBalanceChange={() => undefined}
      />,
    );
    expect(
      screen.getByLabelText(
        RECONCILE_INVESTMENT_INPUTS_VIEW_COPY.alreadyInvestedLabel,
      ).parentElement?.textContent,
    ).toContain(CURRENCY_INPUT_COPY.prefix);
  });

  it("shows each holding's entered balance", () => {
    render(
      <ReconcileInvestmentInputsView
        alreadyInvested={undefined}
        holdingBalances={{ h1: 1234 }}
        holdings={holdings}
        onAlreadyInvestedChange={() => undefined}
        onHoldingBalanceChange={() => undefined}
      />,
    );
    const input = screen.getByLabelText<HTMLInputElement>(
      RECONCILE_INVESTMENT_INPUTS_VIEW_COPY.holdingBalanceAriaLabel(
        "Total market",
      ),
    );
    expect(input.value).toBe("1234");
  });

  it("reports a changed holding balance", () => {
    const onHoldingBalanceChange = vi.fn();
    render(
      <ReconcileInvestmentInputsView
        alreadyInvested={undefined}
        holdingBalances={{}}
        holdings={holdings}
        onAlreadyInvestedChange={() => undefined}
        onHoldingBalanceChange={onHoldingBalanceChange}
      />,
    );
    fireEvent.change(
      screen.getByLabelText(
        RECONCILE_INVESTMENT_INPUTS_VIEW_COPY.holdingBalanceAriaLabel(
          "Total market",
        ),
      ),
      { target: { value: "800" } },
    );
    expect(onHoldingBalanceChange).toHaveBeenCalledWith("h1", 800);
  });

  it("reports a cleared amount already invested as undefined", () => {
    const onAlreadyInvestedChange = vi.fn();
    render(
      <ReconcileInvestmentInputsView
        alreadyInvested={50}
        holdingBalances={{}}
        holdings={holdings}
        onAlreadyInvestedChange={onAlreadyInvestedChange}
        onHoldingBalanceChange={() => undefined}
      />,
    );
    fireEvent.change(
      screen.getByLabelText(
        RECONCILE_INVESTMENT_INPUTS_VIEW_COPY.alreadyInvestedLabel,
      ),
      { target: { value: "" } },
    );
    expect(onAlreadyInvestedChange).toHaveBeenCalledWith(undefined);
  });

  it("ignores a negative amount already invested", () => {
    const onAlreadyInvestedChange = vi.fn();
    render(
      <ReconcileInvestmentInputsView
        alreadyInvested={50}
        holdingBalances={{}}
        holdings={holdings}
        onAlreadyInvestedChange={onAlreadyInvestedChange}
        onHoldingBalanceChange={() => undefined}
      />,
    );
    fireEvent.change(
      screen.getByLabelText(
        RECONCILE_INVESTMENT_INPUTS_VIEW_COPY.alreadyInvestedLabel,
      ),
      { target: { value: "-100" } },
    );
    expect(onAlreadyInvestedChange).not.toHaveBeenCalled();
  });

  it("shows the empty state when there are no holdings", () => {
    render(
      <ReconcileInvestmentInputsView
        alreadyInvested={undefined}
        holdingBalances={{}}
        holdings={[]}
        onAlreadyInvestedChange={() => undefined}
        onHoldingBalanceChange={() => undefined}
      />,
    );
    expect(
      screen.getByText(RECONCILE_INVESTMENT_INPUTS_VIEW_COPY.emptyState),
    ).toBeDefined();
  });

  it.each([
    [
      "a holding's balance",
      RECONCILE_INVESTMENT_INPUTS_VIEW_COPY.holdingBalanceAriaLabel(
        "Total market",
      ),
    ],
    [
      "the amount already invested",
      RECONCILE_INVESTMENT_INPUTS_VIEW_COPY.alreadyInvestedLabel,
    ],
  ])("steps %s by a cent", (_name, label) => {
    render(
      <ReconcileInvestmentInputsView
        alreadyInvested={50}
        holdingBalances={{ h1: 50 }}
        holdings={holdings}
        onAlreadyInvestedChange={() => undefined}
        onHoldingBalanceChange={() => undefined}
      />,
    );
    expect(screen.getByLabelText<HTMLInputElement>(label).step).toBe("0.01");
  });
});
