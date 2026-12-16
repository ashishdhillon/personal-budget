import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/data/ledgers", () => ({ listLedgerRecords: vi.fn() }));
vi.mock("@/server/data/transactions", () => ({ listAllTransactions: vi.fn() }));

import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";
import { monthBounds } from "@/lib/reconciliation/ledger-month-figures";
import { listLedgerMonthFigures } from "@/server/data/ledger-figures";
import { listLedgerRecords } from "@/server/data/ledgers";
import { listAllTransactions } from "@/server/data/transactions";

const DECEMBER = monthBounds("2026-12")!;

function makeDeposit(ledgerId: string, amount: number) {
  return {
    id: `tx-${ledgerId}`,
    ledgerId,
    type: BudgetLedgerTransactionType.Deposit,
    date: "2026-12-05",
    amount,
    description: "deposit",
    createdAt: new Date("2026-01-01T12:00:00.000Z"),
    order: "V",
  };
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("listLedgerMonthFigures", () => {
  it("reads the caller's ledger records once", async () => {
    vi.mocked(listLedgerRecords).mockResolvedValue([]);
    vi.mocked(listAllTransactions).mockResolvedValue([]);
    await listLedgerMonthFigures("uid-1", DECEMBER);
    expect(vi.mocked(listLedgerRecords).mock.calls).toEqual([["uid-1"]]);
  });

  it("reads all the caller's transactions in one call", async () => {
    vi.mocked(listLedgerRecords).mockResolvedValue([]);
    vi.mocked(listAllTransactions).mockResolvedValue([]);
    await listLedgerMonthFigures("uid-1", DECEMBER);
    expect(vi.mocked(listAllTransactions).mock.calls).toEqual([["uid-1"]]);
  });

  it("returns an empty list when the user has no ledgers", async () => {
    vi.mocked(listLedgerRecords).mockResolvedValue([]);
    vi.mocked(listAllTransactions).mockResolvedValue([makeDeposit("a", 50)]);
    expect(await listLedgerMonthFigures("uid-1", DECEMBER)).toEqual([]);
  });

  it("gives each ledger figures from only its own transactions", async () => {
    vi.mocked(listLedgerRecords).mockResolvedValue([
      { id: "a", name: "Primary", cashCap: 100 },
      { id: "b", name: "Travel", cashCap: 100 },
    ]);
    vi.mocked(listAllTransactions).mockResolvedValue([
      makeDeposit("a", 150),
      makeDeposit("b", 400),
    ]);
    const figures = await listLedgerMonthFigures("uid-1", DECEMBER);
    expect(figures.map((f) => [f.ledgerId, f.monthlyInvestmentTarget])).toEqual(
      [
        ["a", 50],
        ["b", 300],
      ],
    );
  });
});
