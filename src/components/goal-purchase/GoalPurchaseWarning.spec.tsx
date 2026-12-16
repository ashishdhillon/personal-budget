import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { GOAL_PURCHASE_WARNING_COPY as COPY } from "@/components/goal-purchase/copy";
import { GoalPurchaseWarning } from "@/components/goal-purchase/GoalPurchaseWarning";

afterEach(cleanup);

describe("GoalPurchaseWarning", () => {
  it("says there is not enough cash and how much the ledger has", () => {
    render(<GoalPurchaseWarning ledgerCashBalance={1100} />);
    expect(screen.getByText(COPY.message("$1,100.00"))).toBeDefined();
  });

  it("takes the id the amount input points at", () => {
    render(
      <GoalPurchaseWarning id="amount-warning" ledgerCashBalance={1100} />,
    );
    expect(screen.getByText(COPY.message("$1,100.00")).id).toBe(
      "amount-warning",
    );
  });
});
