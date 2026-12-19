import { describe, expect, it } from "vitest";

import {
  type ReconciliationExpense,
  ReconciliationExpenseType,
} from "@/lib/firebase/schema/reconciliation-expenses";
import {
  countedExpenses,
  monthExpenses,
} from "@/lib/reconciliation/counted-expenses";
import {
  makeClosedMonth,
  makeReconciliation,
} from "@/lib/reconciliation/fixtures";

function makeExpense(
  overrides: Partial<ReconciliationExpense> = {},
): ReconciliationExpense {
  return {
    id: "electric",
    name: "Electric",
    type: ReconciliationExpenseType.StatementBalance,
    typicalAmount: 95,
    ...overrides,
  };
}

describe("countedExpenses", () => {
  it("counts an entered bill at its amount", () => {
    expect(countedExpenses({ electric: 118 }, [makeExpense()])).toEqual([
      { amount: 118, estimated: false, id: "electric", name: "Electric" },
    ]);
  });

  it("counts a bill never entered at its expected amount, estimated", () => {
    expect(countedExpenses({}, [makeExpense()])).toEqual([
      { amount: 95, estimated: true, id: "electric", name: "Electric" },
    ]);
  });

  it("counts a fixed bill at its own amount, whatever was stored", () => {
    expect(
      countedExpenses({ electric: 118 }, [makeExpense({ isFixed: true })]),
    ).toEqual([
      { amount: 95, estimated: false, id: "electric", name: "Electric" },
    ]);
  });

  it("leaves out a bill that isn't set aside", () => {
    expect(
      countedExpenses({ electric: 118 }, [
        makeExpense({ type: ReconciliationExpenseType.NotSetAside }),
      ]),
    ).toEqual([]);
  });
});

describe("monthExpenses", () => {
  it("reads a closed month from its snapshot", () => {
    const expenses = [
      { amount: 88, estimated: true, id: "electric", name: "Power" },
    ];
    const month = makeReconciliation({
      closed: makeClosedMonth({ expenses }),
      expenseAmounts: { electric: 1 },
    });
    expect(monthExpenses(month, [makeExpense()])).toEqual(expenses);
  });

  it("reads an open month from its inputs and today's expenses", () => {
    const month = makeReconciliation({ expenseAmounts: {} });
    expect(monthExpenses(month, [makeExpense()])).toEqual([
      { amount: 95, estimated: true, id: "electric", name: "Electric" },
    ]);
  });

  it("has only the entered amounts of a month whose snapshot can't be read", () => {
    const month = makeReconciliation({
      closedUnreadable: true,
      expenseAmounts: { electric: 141 },
    });
    expect(
      monthExpenses(month, [makeExpense(), makeExpense({ id: "water" })]),
    ).toEqual([
      { amount: 141, estimated: false, id: "electric", name: "Electric" },
    ]);
  });
});
