import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ExpenseSummary } from "@/components/expenses/ExpenseSummary";
import { EXPENSE_SUMMARY_COPY as COPY } from "@/components/expenses/ExpenseSummary/ExpenseSummary.copy";
import { EXPENSE_TYPE_COPY } from "@/components/expenses/ExpenseType.copy";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";

afterEach(cleanup);

const cards = [{ id: "rewards", name: "Rewards Card" }];

describe("ExpenseSummary", () => {
  it.each([
    ReconciliationExpenseType.NotSetAside,
    ReconciliationExpenseType.RunningBalance,
    ReconciliationExpenseType.StatementBalance,
  ])("shows the type and typical amount of a %s expense", (type) => {
    render(
      <ExpenseSummary
        cards={cards}
        expense={{ id: "e1", name: "Electric", type, typicalAmount: 1234.5 }}
      />,
    );
    expect(
      screen.getByText(
        COPY.detail(EXPENSE_TYPE_COPY.labels[type], "$1,234.50"),
      ),
    ).toBeDefined();
  });

  it.each([
    ["names the card", "rewards", COPY.chargedTo("Rewards Card")],
    ["covers a missing card", "gone", COPY.chargedToUnknownCard],
  ])("%s an expense is charged to", (_name, cardId, label) => {
    render(
      <ExpenseSummary
        cards={cards}
        expense={{
          cardId,
          id: "e1",
          name: "Streaming",
          type: ReconciliationExpenseType.NotSetAside,
          typicalAmount: 15,
        }}
      />,
    );
    expect(screen.getByText(COPY.detail(label, "$15.00"))).toBeDefined();
  });
});
