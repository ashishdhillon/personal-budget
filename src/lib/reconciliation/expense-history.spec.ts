import { describe, expect, it } from "vitest";

import type { ClosedMonthExpenseRow } from "@/lib/firebase/schema/closed-months";
import {
  type ReconciliationExpense,
  ReconciliationExpenseType,
} from "@/lib/firebase/schema/reconciliation-expenses";
import {
  buildExpenseHistory,
  expenseHistoryStart,
} from "@/lib/reconciliation/expense-history";
import {
  makeClosedMonth,
  makeReconciliation,
} from "@/lib/reconciliation/fixtures";

const electric: ReconciliationExpense = {
  id: "electric",
  name: "Electric Bill",
  type: ReconciliationExpenseType.StatementBalance,
  typicalAmount: 120,
};

function closedWith(month: string, row: Partial<ClosedMonthExpenseRow>) {
  return makeReconciliation({
    closed: makeClosedMonth({
      expenses: [
        {
          amount: 130,
          estimated: false,
          id: "electric",
          name: "Electric Bill",
          ...row,
        },
      ],
    }),
    month,
  });
}

describe("expenseHistoryStart", () => {
  it("is 11 months before the last, across the year", () => {
    expect(expenseHistoryStart("2026-11")).toBe("2025-12");
  });
});

describe("buildExpenseHistory", () => {
  it("has one row per month, newest first", () => {
    const { months } = buildExpenseHistory(electric, [], "2026-02");
    expect(months.map(({ month }) => month)).toEqual([
      "2026-02",
      "2026-01",
      "2025-12",
      "2025-11",
      "2025-10",
      "2025-09",
      "2025-08",
      "2025-07",
      "2025-06",
      "2025-05",
      "2025-04",
      "2025-03",
    ]);
  });

  it("has no amount for a month with no reconciliation", () => {
    const { months } = buildExpenseHistory(electric, [], "2026-11");
    expect(months[0]).toEqual({ estimated: false, month: "2026-11" });
  });

  it("has no amount for a month that didn't count the expense", () => {
    const { months } = buildExpenseHistory(
      electric,
      [closedWith("2026-11", { id: "water" })],
      "2026-11",
    );
    expect(months[0]).toEqual({ estimated: false, month: "2026-11" });
  });

  it("puts each month's amount on its own row", () => {
    const { months } = buildExpenseHistory(
      electric,
      [
        closedWith("2026-09", { amount: 90 }),
        closedWith("2026-11", { amount: 110 }),
      ],
      "2026-11",
    );
    expect(months.slice(0, 3).map(({ amount }) => amount)).toEqual([
      110,
      undefined,
      90,
    ]);
  });

  it("marks an estimated amount", () => {
    const { months } = buildExpenseHistory(
      electric,
      [closedWith("2026-11", { estimated: true })],
      "2026-11",
    );
    expect(months[0]?.estimated).toBe(true);
  });

  it("keeps the name a month had when it isn't today's", () => {
    const { months } = buildExpenseHistory(
      electric,
      [closedWith("2026-11", { name: "Power" })],
      "2026-11",
    );
    expect(months[0]?.recordedName).toBe("Power");
  });

  it("gives no recorded name when it is today's", () => {
    const { months } = buildExpenseHistory(
      electric,
      [closedWith("2026-11", {})],
      "2026-11",
    );
    expect(months[0]).not.toHaveProperty("recordedName");
  });

  it("averages the amounts that weren't estimated", () => {
    const { average } = buildExpenseHistory(
      electric,
      [
        closedWith("2026-09", { amount: 90 }),
        closedWith("2026-10", { amount: 5000, estimated: true }),
        closedWith("2026-11", { amount: 110 }),
      ],
      "2026-11",
    );
    expect(average).toBe(100);
  });

  it("rounds the average to whole cents", () => {
    const { average } = buildExpenseHistory(
      electric,
      [
        closedWith("2026-09", { amount: 100 }),
        closedWith("2026-10", { amount: 100 }),
        closedWith("2026-11", { amount: 101 }),
      ],
      "2026-11",
    );
    expect(average).toBe(100.33);
  });

  it("has no average when every amount is an estimate", () => {
    expect(
      buildExpenseHistory(
        electric,
        [closedWith("2026-11", { estimated: true })],
        "2026-11",
      ),
    ).not.toHaveProperty("average");
  });
});
