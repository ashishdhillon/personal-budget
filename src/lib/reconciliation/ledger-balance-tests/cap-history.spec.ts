import { describe, expect, it } from "vitest";

import {
  type BudgetLedgerTransaction,
  BudgetLedgerTransactionType,
} from "@/lib/firebase/schema/budget-ledger-transactions";
import { calculateLedgerBalance } from "@/lib/reconciliation/ledger-balance";

function makeDeposit(
  date: string,
  amount: number,
  id = `tx-${date}`,
): BudgetLedgerTransaction {
  return {
    amount,
    createdAt: new Date(`${date}T12:00:00.000Z`),
    date,
    description: "deposit",
    id,
    ledgerId: "ledger-1",
    order: "V",
    type: BudgetLedgerTransactionType.Deposit,
  };
}

// $300 on Mar 1 and $300 on Mar 10, with the cap changed on Mar 5.
const twoDeposits = [
  makeDeposit("2026-03-01", 300),
  makeDeposit("2026-03-10", 300),
];

describe("calculateLedgerBalance — a cash cap change applies going forward", () => {
  it("keeps the earlier deposit's split when the cap is raised between deposits", () => {
    // $200 cap on Mar 1: $200 cash, $100 invested. Raised to $1,000 on Mar 5:
    // the Mar 10 deposit all stays cash.
    expect(
      calculateLedgerBalance({
        ledger: {
          cashCap: 1000,
          priorSettings: { "2026-03-05": { cashCap: 200 } },
        },
        transactions: twoDeposits,
      }),
    ).toEqual({ cashBalance: 500, investmentBalance: 100 });
  });

  it("keeps the earlier deposit's split when the cap is lowered between deposits", () => {
    // $1,000 cap on Mar 1: all $300 cash. Lowered to $400 on Mar 5: the Mar
    // 10 deposit fills cash to $400 and invests $200.
    expect(
      calculateLedgerBalance({
        ledger: {
          cashCap: 400,
          priorSettings: { "2026-03-05": { cashCap: 1000 } },
        },
        transactions: twoDeposits,
      }),
    ).toEqual({ cashBalance: 400, investmentBalance: 200 });
  });

  it("settles a deposit on the day of the change with the new cap", () => {
    // Changed on Mar 10, the day of the second deposit: that whole day uses
    // the new $1,000 cap.
    expect(
      calculateLedgerBalance({
        ledger: {
          cashCap: 1000,
          priorSettings: { "2026-03-10": { cashCap: 200 } },
        },
        transactions: twoDeposits,
      }),
    ).toEqual({ cashBalance: 500, investmentBalance: 100 });
  });

  it("settles a deposit the day before the change with the old cap", () => {
    // Changed on Mar 11: both deposits settle under the old $200 cap.
    expect(
      calculateLedgerBalance({
        ledger: {
          cashCap: 1000,
          priorSettings: { "2026-03-11": { cashCap: 200 } },
        },
        transactions: twoDeposits,
      }),
    ).toEqual({ cashBalance: 200, investmentBalance: 400 });
  });

  it("settles days before an added cap with no cap", () => {
    // No cap until Mar 5, then a $100 cap: Mar 1's $300 stays cash.
    expect(
      calculateLedgerBalance({
        ledger: {
          cashCap: 100,
          priorSettings: { "2026-03-05": { cashCap: undefined } },
        },
        transactions: twoDeposits,
      }),
    ).toEqual({ cashBalance: 300, investmentBalance: 300 });
  });

  it("uses each change's cap over several changes", () => {
    // $100 until Mar 5, $250 until Mar 8, $600 from then on.
    expect(
      calculateLedgerBalance({
        ledger: {
          cashCap: 600,
          priorSettings: {
            "2026-03-05": { cashCap: 100 },
            "2026-03-08": { cashCap: 250 },
          },
        },
        transactions: [
          makeDeposit("2026-03-01", 300),
          makeDeposit("2026-03-06", 300),
          makeDeposit("2026-03-10", 300),
        ],
      }),
    ).toEqual({ cashBalance: 550, investmentBalance: 350 });
  });
});
