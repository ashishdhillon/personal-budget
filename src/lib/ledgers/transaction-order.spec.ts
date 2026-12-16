import { describe, expect, it } from "vitest";

import {
  type BudgetLedgerTransaction,
  BudgetLedgerTransactionType,
} from "@/lib/firebase/schema/budget-ledger-transactions";
import {
  compareLedgerTransactions,
  orderKeyAtEndOfDay,
} from "@/lib/ledgers/transaction-order";

function makeTransaction(
  overrides: Partial<BudgetLedgerTransaction> = {},
): BudgetLedgerTransaction {
  return {
    id: "-Na",
    ledgerId: "ledger-1",
    type: BudgetLedgerTransactionType.Deposit,
    date: "2026-12-03",
    amount: 100,
    description: "deposit",
    createdAt: new Date("2026-01-01T12:00:00.000Z"),
    order: "V",
    ...overrides,
  };
}

const order = (transactions: BudgetLedgerTransaction[]) =>
  [...transactions].sort(compareLedgerTransactions).map((tx) => tx.id);

describe("compareLedgerTransactions", () => {
  it("orders by calendar day first", () => {
    expect(
      order([
        makeTransaction({ id: "-Na", date: "2026-12-10" }),
        makeTransaction({ id: "-Nb", date: "2026-12-09" }),
      ]),
    ).toEqual(["-Nb", "-Na"]);
  });

  it("lists a same-day expense with the earlier key first", () => {
    expect(
      order([
        makeTransaction({ id: "-Na", order: "l" }),
        makeTransaction({
          id: "-Nz",
          type: BudgetLedgerTransactionType.Expense,
          order: "V",
        }),
      ]),
    ).toEqual(["-Nz", "-Na"]);
  });

  it("orders by order key, not by when the transaction was entered", () => {
    expect(
      order([
        makeTransaction({
          id: "-Na",
          order: "l",
          createdAt: new Date("2026-12-03T10:00:00.000Z"),
        }),
        makeTransaction({
          id: "-Nb",
          order: "V",
          createdAt: new Date("2026-12-03T11:00:00.000Z"),
        }),
      ]),
    ).toEqual(["-Nb", "-Na"]);
  });

  it("breaks a tie between equal order keys by id, whatever the input order", () => {
    const first = makeTransaction({ id: "-Nb", order: "V" });
    const second = makeTransaction({
      id: "-Na",
      type: BudgetLedgerTransactionType.Expense,
      order: "V",
    });
    expect([order([first, second]), order([second, first])]).toEqual([
      ["-Na", "-Nb"],
      ["-Na", "-Nb"],
    ]);
  });
});

describe("orderKeyAtEndOfDay", () => {
  it("sorts after every key on the day", () => {
    const key = orderKeyAtEndOfDay(
      [
        makeTransaction({ id: "-Na", order: "V" }),
        makeTransaction({ id: "-Nb", order: "l" }),
      ],
      "2026-12-03",
    );
    expect(key > "l").toBe(true);
  });

  it("ignores transactions on other days", () => {
    const key = orderKeyAtEndOfDay(
      [makeTransaction({ id: "-Na", date: "2026-12-04", order: "z" })],
      "2026-12-03",
    );
    expect(key < "z").toBe(true);
  });

  it("ignores the transaction being placed", () => {
    const key = orderKeyAtEndOfDay(
      [
        makeTransaction({ id: "-Na", order: "V" }),
        makeTransaction({ id: "-Nb", order: "z" }),
      ],
      "2026-12-03",
      "-Nb",
    );
    expect(key > "V" && key < "z").toBe(true);
  });
});
