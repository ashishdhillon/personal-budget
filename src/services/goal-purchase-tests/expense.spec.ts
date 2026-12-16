import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("firebase/database", () => ({
  getDatabase: vi.fn(),
  push: vi.fn(),
  ref: vi.fn(),
  remove: vi.fn(),
  runTransaction: vi.fn(),
  set: vi.fn(),
}));

vi.mock("@/lib/firebase/client", () => ({
  getClientApp: vi.fn(() => ({ name: "mock-app" })),
}));

import { getDatabase, push, ref, remove, set } from "firebase/database";

import { BudgetLedgerTransactionType } from "@/lib/firebase/schema/budget-ledger-transactions";
import type { BudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import { purchaseGoal } from "@/services/goal-purchase";

const mockDb = { type: "mock-db" };
const mockRef = { type: "mock-ref" };

function makeGoal(
  overrides: Partial<BudgetLedgerSavingsGoal> = {},
): BudgetLedgerSavingsGoal {
  return {
    id: "goal-1",
    ledgerId: "ledger-1",
    name: "New Laptop",
    targetAmount: 1500,
    fundedAmount: 1500,
    priority: 1,
    kind: "single",
    purchases: [],
    ...overrides,
  };
}

beforeEach(async () => {
  const { runTransaction } = await import("firebase/database");
  vi.mocked(getDatabase).mockReturnValue(mockDb as never);
  vi.mocked(ref).mockReturnValue(mockRef as never);
  vi.mocked(runTransaction).mockResolvedValue({
    committed: true,
    snapshot: { exists: () => true },
  } as never);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("purchaseGoal expense", () => {
  describe("creates an expense transaction on the goal's ledger", () => {
    it("pushes a transaction with type Expense to firebase", async () => {
      const newRef = { key: "txn-new" };
      vi.mocked(push).mockReturnValue(newRef as never);
      vi.mocked(set).mockResolvedValue(undefined);

      const goal = makeGoal({ ledgerId: "ledger-abc" });
      const purchaseDate = new Date("2024-06-15T00:00:00.000Z");

      await purchaseGoal("uid-1", goal, {
        amount: 1499.99,
        date: purchaseDate,
        description: "Studio Display",
      });

      const setCall = vi.mocked(set).mock.calls[0] ?? [];
      const payload = setCall[1] as {
        type: string;
        amount: number;
        date: string;
        description: string;
      };
      expect(payload.type).toBe(BudgetLedgerTransactionType.Expense);
      expect(payload.amount).toBe(1499.99);
      expect(payload.date).toBe(purchaseDate.toISOString());
      expect(payload.description).toBe("Studio Display");
    });

    it("falls back to the goal name when description is empty", async () => {
      const newRef = { key: "txn-new" };
      vi.mocked(push).mockReturnValue(newRef as never);
      vi.mocked(set).mockResolvedValue(undefined);

      const goal = makeGoal({ name: "New Laptop", ledgerId: "ledger-abc" });

      await purchaseGoal("uid-1", goal, {
        amount: 1500,
        date: new Date("2024-06-15T00:00:00.000Z"),
        description: "",
      });

      const setCall = vi.mocked(set).mock.calls[0] ?? [];
      const payload = setCall[1] as { description: string };
      expect(payload.description).toBe("New Laptop");
    });

    it("falls back to the goal name when description is whitespace", async () => {
      const newRef = { key: "txn-new" };
      vi.mocked(push).mockReturnValue(newRef as never);
      vi.mocked(set).mockResolvedValue(undefined);

      const goal = makeGoal({ name: "New Laptop", ledgerId: "ledger-abc" });

      await purchaseGoal("uid-1", goal, {
        amount: 1500,
        date: new Date("2024-06-15T00:00:00.000Z"),
        description: "   ",
      });

      const setCall = vi.mocked(set).mock.calls[0] ?? [];
      const payload = setCall[1] as { description: string };
      expect(payload.description).toBe("New Laptop");
    });

    it("names the goal on the expense", async () => {
      vi.mocked(push).mockReturnValue({ key: "txn-new" } as never);
      vi.mocked(set).mockResolvedValue(undefined);

      await purchaseGoal("uid-1", makeGoal({ id: "goal-laptop" }), {
        amount: 1500,
        date: new Date("2024-06-15T00:00:00.000Z"),
        description: "Laptop",
      });

      const payload = vi.mocked(set).mock.calls[0]?.[1] as { goalId?: string };
      expect(payload.goalId).toBe("goal-laptop");
    });

    it("writes the transaction to the goal's ledger path", async () => {
      const newRef = { key: "txn-new" };
      vi.mocked(push).mockReturnValue(newRef as never);
      vi.mocked(set).mockResolvedValue(undefined);

      const goal = makeGoal({ ledgerId: "ledger-xyz" });

      await purchaseGoal("uid-1", goal, {
        amount: 500,
        date: new Date("2024-01-01T00:00:00.000Z"),
        description: "Vacation",
      });

      expect(ref).toHaveBeenCalledWith(
        mockDb,
        "users/uid-1/budgetLedgerTransactions/ledger-xyz",
      );
    });
  });

  describe("compensates on partial failure", () => {
    it("deletes the transaction and rethrows if the goal update fails", async () => {
      const { runTransaction } = await import("firebase/database");

      const newRef = { key: "txn-comp" };
      vi.mocked(push).mockReturnValue(newRef as never);
      vi.mocked(set).mockResolvedValue(undefined);
      vi.mocked(runTransaction).mockRejectedValue(new Error("delete failed"));
      vi.mocked(remove).mockResolvedValue(undefined);

      const goal = makeGoal({ id: "goal-1", ledgerId: "ledger-1" });

      await expect(
        purchaseGoal("uid-1", goal, {
          amount: 1500,
          date: new Date("2024-06-01T00:00:00.000Z"),
          description: "New laptop",
        }),
      ).rejects.toThrow("delete failed");

      expect(remove).toHaveBeenCalled();
    });

    it("throws an AggregateError preserving both errors if rollback also fails", async () => {
      const { runTransaction } = await import("firebase/database");

      const newRef = { key: "txn-comp" };
      vi.mocked(push).mockReturnValue(newRef as never);
      vi.mocked(set).mockResolvedValue(undefined);
      const deletionErr = new Error("delete failed");
      const rollbackErr = new Error("rollback failed");
      vi.mocked(runTransaction).mockRejectedValue(deletionErr);
      vi.mocked(remove).mockRejectedValue(rollbackErr);

      const goal = makeGoal({ id: "goal-1", ledgerId: "ledger-1" });

      const thrown = await purchaseGoal("uid-1", goal, {
        amount: 1500,
        date: new Date("2024-06-01T00:00:00.000Z"),
        description: "New laptop",
      }).catch((e: unknown) => e);

      expect(thrown).toBeInstanceOf(AggregateError);
      const aggregate = thrown as AggregateError;
      expect(aggregate.message).toBe(
        "Goal update failed and transaction rollback also failed",
      );
      expect(aggregate.errors).toContain(deletionErr);
      expect(aggregate.errors).toContain(rollbackErr);
    });
  });
});
