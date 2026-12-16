import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { LEDGER_TRANSACTION_LIST_COPY as COPY } from "@/components/ledger-transactions/copy";
import { LedgerTransactionGoalNote } from "@/components/ledger-transactions/LedgerTransactionGoalNote";

afterEach(cleanup);

describe("LedgerTransactionGoalNote", () => {
  it("links a goal that is there", () => {
    render(
      <LedgerTransactionGoalNote
        goalLink={{ goalId: "trip", goalName: "Trip", isGoalDeleted: false }}
      />,
    );
    expect(
      screen
        .getByRole("link", { name: COPY.goalLinkLabel("Trip") })
        .getAttribute("href"),
    ).toBe("/goals/trip/purchase");
  });

  it("marks a deleted goal's purchase", () => {
    render(
      <LedgerTransactionGoalNote
        goalLink={{ goalId: "sofa", isGoalDeleted: true }}
      />,
    );
    expect(screen.getByText(COPY.deletedGoalLabel)).toBeDefined();
  });

  it("marks a purchase whose goal hasn't loaded", () => {
    render(
      <LedgerTransactionGoalNote
        goalLink={{ goalId: "sofa", isGoalDeleted: false }}
      />,
    );
    expect(screen.getByText(COPY.goalPurchaseLabel)).toBeDefined();
  });

  it("marks a goal's funding moved between ledgers", () => {
    render(<LedgerTransactionGoalNote isGoalTransfer />);
    expect(screen.getByText(COPY.goalTransferLabel)).toBeDefined();
  });
});
