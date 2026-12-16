import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { GOAL_CASH_CAP_WARNING_COPY } from "@/components/goals/copy";
import { GoalCashCapWarning } from "@/components/goals/GoalCashCapWarning";

afterEach(cleanup);

describe("GoalCashCapWarning", () => {
  it("names the ledger's cash cap in its information", () => {
    render(<GoalCashCapWarning cashCap={500} />);
    expect(screen.getByRole("button").textContent).toContain(
      GOAL_CASH_CAP_WARNING_COPY.label("$500.00"),
    );
  });
});
