import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("firebase/database", () => ({
  get: vi.fn(),
  getDatabase: vi.fn(),
  push: vi.fn(),
  ref: vi.fn(),
  remove: vi.fn(),
  runTransaction: vi.fn(),
  set: vi.fn(),
  update: vi.fn(),
}));

vi.mock("@/lib/firebase/client", () => ({
  getClientApp: vi.fn(() => ({ name: "mock-app" })),
}));

import { get, ref, runTransaction, update } from "firebase/database";

import type { FirebaseSavingsGoalPurchase } from "@/lib/firebase/schema/savings-goals";
import {
  deleteTransactionAndGoalPurchase,
  updateTransactionAndGoalPurchase,
} from "@/services/goal-purchase";

type PurchaseUpdater = (
  current: FirebaseSavingsGoalPurchase | null,
) => FirebaseSavingsGoalPurchase | null;

const storedGoals = {
  trip: {
    name: "Trip",
    targetAmount: 3000,
    fundedAmount: 1200,
    priority: 1,
    kind: "single",
    purchases: {
      airfare: { amount: 640, date: "2026-03-09", transactionId: "txn-air" },
      hotel: { amount: 300, date: "2026-03-10", transactionId: "txn-hotel" },
    },
  },
  // Stored before fundedAmount existed: must never be rewritten.
  laptop: { name: "Laptop", targetAmount: 1500, priority: 2 },
};

function storedExpense(description: string) {
  return {
    type: "expense",
    date: "2026-03-09",
    amount: 640,
    description,
    createdAt: "2026-03-09T12:00:00.000Z",
    order: "V",
  };
}

const storedTransactions = {
  "txn-air": storedExpense("Airfare"),
  "txn-hotel": storedExpense("Hotel"),
  "txn-rent": storedExpense("Rent"),
};

const edit = {
  amount: 710,
  date: "2026-04-01",
  description: "Airfare, rebooked",
};

beforeEach(() => {
  vi.mocked(ref).mockImplementation(
    (_db, path) => ({ path: path ?? "" }) as never,
  );
  vi.mocked(get).mockImplementation((query) => {
    const { path } = query as unknown as { path: string };
    return Promise.resolve({
      exists: () => true,
      val: () =>
        path.includes("budgetLedgerTransactions")
          ? storedTransactions
          : storedGoals,
    } as never);
  });
  vi.mocked(update).mockResolvedValue(undefined);
  vi.mocked(runTransaction).mockResolvedValue({ committed: true } as never);
});

afterEach(() => {
  vi.resetAllMocks();
});

function purchaseUpdater(): PurchaseUpdater {
  const call = vi.mocked(runTransaction).mock.calls[0];
  if (call === undefined) throw new Error("runTransaction was not called");
  return call[1] as PurchaseUpdater;
}

describe("updateTransactionAndGoalPurchase", () => {
  it("saves the edited transaction", async () => {
    await updateTransactionAndGoalPurchase(
      "uid-1",
      "ledger-1",
      "txn-air",
      edit,
    );

    expect(update).toHaveBeenCalledWith(
      { path: "users/uid-1/budgetLedgerTransactions/ledger-1/txn-air" },
      expect.objectContaining({ amount: 710 }),
    );
  });

  it("updates only the linked purchase", async () => {
    await updateTransactionAndGoalPurchase(
      "uid-1",
      "ledger-1",
      "txn-air",
      edit,
    );

    expect(vi.mocked(runTransaction).mock.calls.map((call) => call[0])).toEqual(
      [
        {
          path: "users/uid-1/budgetLedgerSavingsGoals/ledger-1/trip/purchases/airfare",
        },
      ],
    );
  });

  it("gives the purchase the expense's amount and day", async () => {
    await updateTransactionAndGoalPurchase(
      "uid-1",
      "ledger-1",
      "txn-air",
      edit,
    );

    expect(
      purchaseUpdater()({
        amount: 640,
        date: "2026-03-09",
        transactionId: "txn-air",
      }),
    ).toEqual({ amount: 710, date: "2026-04-01", transactionId: "txn-air" });
  });

  it("never recreates a purchase removed meanwhile", async () => {
    await updateTransactionAndGoalPurchase(
      "uid-1",
      "ledger-1",
      "txn-air",
      edit,
    );

    expect(purchaseUpdater()(null)).toBeNull();
  });

  it("writes no goal for a transaction no purchase links to", async () => {
    await updateTransactionAndGoalPurchase(
      "uid-1",
      "ledger-1",
      "txn-rent",
      edit,
    );

    expect(runTransaction).not.toHaveBeenCalled();
  });
});

describe("deleteTransactionAndGoalPurchase", () => {
  it("removes the transaction and its linked purchase in one write", async () => {
    await deleteTransactionAndGoalPurchase("uid-1", "ledger-1", "txn-air");

    expect(update).toHaveBeenCalledExactlyOnceWith(
      { path: "users/uid-1" },
      {
        "budgetLedgerTransactions/ledger-1/txn-air": null,
        "budgetLedgerSavingsGoals/ledger-1/trip/purchases/airfare": null,
      },
    );
  });

  it("removes only the transaction when no purchase links to it", async () => {
    await deleteTransactionAndGoalPurchase("uid-1", "ledger-1", "txn-rent");

    expect(update).toHaveBeenCalledWith(
      { path: "users/uid-1" },
      { "budgetLedgerTransactions/ledger-1/txn-rent": null },
    );
  });

  it("removes only the transaction when the ledger has no goals", async () => {
    vi.mocked(get).mockResolvedValue({ exists: () => false } as never);

    await deleteTransactionAndGoalPurchase("uid-1", "ledger-1", "txn-air");

    expect(update).toHaveBeenCalledWith(
      { path: "users/uid-1" },
      { "budgetLedgerTransactions/ledger-1/txn-air": null },
    );
  });
});
