import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase/unreadable-records", () => ({
  reportUnreadableRecord: vi.fn(),
}));

import { reportUnreadableRecord } from "@/lib/firebase/unreadable-records";
import { rewriteLedgerGoals } from "@/lib/goal-ledger-rewrite";
import { nextOpenPriority } from "@/lib/goal-move";
import { reopenGoalCancellingPurchase } from "@/lib/goal-reopen";
import { deleteTransactionCancellingPurchase } from "@/lib/transaction-delete";

// Each helper carries on without a record it can't read, so it must report it.
const unreadable = { name: "Broken" } as never;

afterEach(() => {
  vi.clearAllMocks();
});

function expectReported(key: string) {
  expect(reportUnreadableRecord).toHaveBeenCalledWith(key, expect.any(Error));
}

describe("goal helpers given a record they can't read", () => {
  it("reports a goal skipped by a rewrite of its ledger's goals", () => {
    rewriteLedgerGoals(
      { broken: unreadable },
      "fun",
      (goals) => goals,
      "2026-05-04",
    );
    expectReported("broken");
  });

  it("reports a goal skipped when numbering priorities", () => {
    nextOpenPriority({ broken: unreadable });
    expectReported("broken");
  });

  it("reports a goal skipped when deleting a transaction", () => {
    deleteTransactionCancellingPurchase(
      { budgetLedgerSavingsGoals: { fun: { broken: unreadable } } },
      { deletedOn: "2026-05-04", ledgerId: "fun", transactionId: "tx-1" },
    );
    expectReported("broken");
  });

  it("reports a cancelled purchase's unreadable expense", () => {
    reopenGoalCancellingPurchase(
      {
        budgetLedgerSavingsGoals: {
          fun: {
            concert: {
              closedAt: "2026-05-01",
              kind: "single",
              name: "Concert",
              priority: 1,
              purchases: {
                "purchase-1": {
                  amount: 80,
                  date: "2026-05-01",
                  transactionId: "tx-1",
                },
              },
              targetAmount: 100,
            },
          },
        },
        budgetLedgerTransactions: { fun: { "tx-1": unreadable } },
      },
      { goalId: "concert", ledgerId: "fun", reopenedAt: "2026-05-04" },
    );
    expectReported("tx-1");
  });
});
