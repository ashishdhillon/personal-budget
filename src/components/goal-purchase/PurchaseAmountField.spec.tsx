import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  GOAL_PURCHASE_FORM_COPY,
  GOAL_PURCHASE_WARNING_COPY,
} from "@/components/goal-purchase/copy";
import { PurchaseAmountField } from "@/components/goal-purchase/PurchaseAmountField";

afterEach(cleanup);

describe("PurchaseAmountField", () => {
  it("warns under the input when the amount is more than the cash", () => {
    render(
      <PurchaseAmountField
        availableCash={100}
        onChange={vi.fn()}
        value="150"
      />,
    );
    expect(
      screen.getByText(GOAL_PURCHASE_WARNING_COPY.message("$100.00")),
    ).toBeDefined();
  });

  it("shows the validation error instead of the warning", () => {
    render(
      <PurchaseAmountField
        availableCash={100}
        error={GOAL_PURCHASE_FORM_COPY.amountError}
        onChange={vi.fn()}
        value="150"
      />,
    );
    expect(
      screen
        .getByLabelText(GOAL_PURCHASE_FORM_COPY.amountLabel)
        .getAttribute("aria-describedby"),
    ).toBe("purchase-amount-error");
  });
});
