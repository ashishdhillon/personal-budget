import { describe, expect, it } from "vitest";

import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";
import { computeMonthlyDepositRate } from "@/lib/goal-funding";
import {
  makeGoal,
  makeTransaction,
  REF_DATE,
} from "@/lib/goal-funding-tests/fixtures";
import { computeLedgerGoalFunding } from "@/lib/goal-ledger-funding";

function makeExpense(
  id: string,
  amount: number,
  date: string,
  goalId?: string,
) {
  return makeTransaction({
    amount,
    date,
    id,
    order: "l",
    type: BudgetLedgerTransactionType.Expense,
    ...(goalId !== undefined ? { goalId } : {}),
  });
}

/** The rate projected from replaying a ledger with one goal. */
function rateOf(transactions: BudgetLedgerTransaction[]): number {
  return computeMonthlyDepositRate(
    computeLedgerGoalFunding([makeGoal()], transactions).inflows,
    REF_DATE,
  );
}

describe("computeMonthlyDepositRate — from the ledger replay", () => {
  it("leaves a same-day goal purchase out of the rate", () => {
    // Jan: $600 in and a $100 goal purchase. $600 over 5 months → $120/month.
    expect(
      rateOf([
        makeTransaction({ amount: 600, date: "2025-01-02" }),
        makeExpense("tx-goal", 100, "2025-01-02", "goal-1"),
      ]),
    ).toBe(120);
  });

  it("nets a same-day expense that is not a goal purchase", () => {
    // Jan: $600 in and a $100 bill. $500 over 5 months → $100/month.
    expect(
      rateOf([
        makeTransaction({ amount: 600, date: "2025-01-02" }),
        makeExpense("tx-bill", 100, "2025-01-02"),
      ]),
    ).toBe(100);
  });

  it("counts only what a deposit adds after refilling an overspent ledger", () => {
    // A $100 bill overspends to -$100; $600 refills it and offers $500.
    expect(
      rateOf([
        makeExpense("tx-bill", 100, "2025-01-01"),
        makeTransaction({ amount: 600, date: "2025-01-15" }),
      ]),
    ).toBe(100);
  });

  it("counts a goal purchase beyond its funding once, through unassigned money", () => {
    // Jan 2: $100 in, offered to the goal; a $150 purchase takes the other
    // $50 from unassigned money. Mar 2's $260 refills that $50 and offers
    // $210. $310 over 5 months.
    expect(
      rateOf([
        makeTransaction({ amount: 100, date: "2025-01-02" }),
        makeExpense("tx-goal", 150, "2025-01-02", "goal-1"),
        makeTransaction({ amount: 260, date: "2025-03-02", id: "tx-2" }),
      ]),
    ).toBe(62);
  });

  it("counts the whole deposit, whatever the cash cap", () => {
    // The replay ignores the cap: $1,500 over 5 months → $300/month.
    expect(
      rateOf([
        makeTransaction({ amount: 1000, date: "2025-01-02" }),
        makeTransaction({ amount: 500, date: "2025-03-02", id: "tx-2" }),
      ]),
    ).toBe(300);
  });
});
