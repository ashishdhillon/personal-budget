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

vi.mock("@/services/user-data-transaction", () => ({
  runUserDataTransaction: vi.fn(),
}));

import { get, ref, remove, runTransaction, update } from "firebase/database";

import type { FirebaseBudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import type { StoredUserData } from "@/lib/user-data";
import {
  deleteTransactionAndGoalPurchase,
  updateTransactionAndGoalPurchase,
} from "@/services/goal-purchase";
import { runUserDataTransaction } from "@/services/user-data-transaction";

type StoredGoal = Partial<FirebaseBudgetLedgerSavingsGoal>;
type GoalUpdater = (
  current: StoredGoal | null,
) => StoredGoal | null | undefined;

const storedGoals = {
  trip: {
    name: "Trip",
    targetAmount: 3000,
    priority: 1,
    kind: "single",
    purchases: {
      airfare: { amount: 640, date: "2026-03-09", transactionId: "txn-air" },
      hotel: { amount: 300, date: "2026-03-10", transactionId: "txn-hotel" },
    },
  },
  // A sparse record from before kinds existed: must never be rewritten.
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
  vi.mocked(runUserDataTransaction).mockResolvedValue({
    committed: true,
  } as never);
});

afterEach(() => {
  vi.resetAllMocks();
});

function goalUpdater(): GoalUpdater {
  const call = vi.mocked(runTransaction).mock.calls[0];
  if (call === undefined) throw new Error("runTransaction was not called");
  return call[1] as GoalUpdater;
}

const airfare = { amount: 640, date: "2026-03-09", transactionId: "txn-air" };
const hotel = { amount: 300, date: "2026-03-10", transactionId: "txn-hotel" };

async function editAirfare(): Promise<GoalUpdater> {
  await updateTransactionAndGoalPurchase("uid-1", "ledger-1", "txn-air", edit);
  return goalUpdater();
}

describe("updateTransactionAndGoalPurchase", () => {
  it("saves the edited transaction", async () => {
    await editAirfare();

    expect(update).toHaveBeenCalledWith(
      { path: "users/uid-1/budgetLedgerTransactions/ledger-1/txn-air" },
      expect.objectContaining({ amount: 710 }),
    );
  });

  it("updates only the goal with the linked purchase", async () => {
    await editAirfare();

    expect(vi.mocked(runTransaction).mock.calls.map((call) => call[0])).toEqual(
      [{ path: "users/uid-1/budgetLedgerSavingsGoals/ledger-1/trip" }],
    );
  });

  it("gives the purchase the expense's amount and day", async () => {
    const updater = await editAirfare();

    expect(
      updater({ kind: "multi", purchases: { airfare, hotel } })?.purchases,
    ).toEqual({
      airfare: { amount: 710, date: "2026-04-01", transactionId: "txn-air" },
      hotel,
    });
  });

  it("moves a closed single-purchase goal's closing day with its purchase", async () => {
    const updater = await editAirfare();

    expect(
      updater({
        kind: "single",
        closedAt: "2026-03-09",
        purchases: { airfare },
      })?.closedAt,
    ).toBe("2026-04-01");
  });

  it("keeps the closing day of a single-purchase goal closed by hand later", async () => {
    const updater = await editAirfare();

    expect(
      updater({
        kind: "single",
        closedAt: "2026-03-20",
        purchases: { airfare },
      })?.closedAt,
    ).toBe("2026-03-20");
  });

  it("keeps the closing day when another purchase that day may have closed the goal", async () => {
    const updater = await editAirfare();

    expect(
      updater({
        kind: "single",
        closedAt: "2026-03-09",
        purchases: { airfare, hotel: { ...hotel, date: "2026-03-09" } },
      })?.closedAt,
    ).toBe("2026-03-09");
  });

  it("keeps a closed multi-purchase goal's closing day", async () => {
    const updater = await editAirfare();

    expect(
      updater({ kind: "multi", closedAt: "2026-03-20", purchases: { airfare } })
        ?.closedAt,
    ).toBe("2026-03-20");
  });

  it("never recreates a purchase removed meanwhile", async () => {
    const updater = await editAirfare();

    expect(updater({ kind: "multi", purchases: { hotel } })).toBeUndefined();
  });

  it("never recreates a goal removed meanwhile", async () => {
    const updater = await editAirfare();

    expect(updater(null)).toBeNull();
  });

  it("passes over a purchase it can't read", async () => {
    const purchases = { broken: null, ...storedGoals.trip.purchases };
    vi.mocked(get).mockImplementation((query) => {
      const { path } = query as unknown as { path: string };
      return Promise.resolve({
        exists: () => true,
        val: () =>
          path.includes("budgetLedgerTransactions")
            ? storedTransactions
            : { trip: { ...storedGoals.trip, purchases } },
      } as never);
    });

    await updateTransactionAndGoalPurchase(
      "uid-1",
      "ledger-1",
      "txn-air",
      edit,
    );

    expect(runTransaction).toHaveBeenCalledOnce();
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
  type UserDataUpdate = (current: StoredUserData) => StoredUserData | undefined;

  function userDataUpdate(): UserDataUpdate {
    const call = vi.mocked(runUserDataTransaction).mock.calls[0];
    if (call === undefined) {
      throw new Error("runUserDataTransaction was not called");
    }
    return call[1];
  }

  const stored = {
    budgetLedgerSavingsGoals: { "ledger-1": storedGoals },
    budgetLedgerTransactions: { "ledger-1": storedTransactions },
  } as StoredUserData;

  it("rewrites the user's data in one transaction", async () => {
    await deleteTransactionAndGoalPurchase("uid-1", "ledger-1", "txn-air");

    expect(runUserDataTransaction).toHaveBeenCalledExactlyOnceWith(
      "uid-1",
      expect.any(Function),
    );
  });

  it("removes the transaction", async () => {
    await deleteTransactionAndGoalPurchase("uid-1", "ledger-1", "txn-air");

    expect(
      userDataUpdate()(stored)?.budgetLedgerTransactions?.["ledger-1"]?.[
        "txn-air"
      ],
    ).toBeUndefined();
  });

  it("removes its linked purchase", async () => {
    await deleteTransactionAndGoalPurchase("uid-1", "ledger-1", "txn-air");

    expect(
      Object.keys(
        userDataUpdate()(stored)?.budgetLedgerSavingsGoals?.["ledger-1"]?.[
          "trip"
        ]?.purchases ?? {},
      ),
    ).toEqual(["hotel"]);
  });

  it("deletes a closed goal when asked to", async () => {
    await deleteTransactionAndGoalPurchase(
      "uid-1",
      "ledger-1",
      "txn-air",
      "delete-goal",
    );
    const closed = {
      ...stored,
      budgetLedgerSavingsGoals: {
        "ledger-1": {
          ...storedGoals,
          trip: { ...storedGoals.trip, closedAt: "2026-03-10" },
        },
      },
    } as StoredUserData;

    expect(
      userDataUpdate()(closed)?.budgetLedgerSavingsGoals?.["ledger-1"]?.["trip"]
        ?.deletedAt,
    ).toBeDefined();
  });

  it("throws when the delete is not committed", async () => {
    vi.mocked(runUserDataTransaction).mockResolvedValue({
      committed: false,
    } as never);

    await expect(
      deleteTransactionAndGoalPurchase("uid-1", "ledger-1", "txn-air"),
    ).rejects.toThrow("Failed to delete transaction");
  });

  it("removes only the transaction when no purchase links to it", async () => {
    await deleteTransactionAndGoalPurchase("uid-1", "ledger-1", "txn-rent");

    expect(remove).toHaveBeenCalledExactlyOnceWith({
      path: "users/uid-1/budgetLedgerTransactions/ledger-1/txn-rent",
    });
  });

  it("removes only the transaction when the ledger has no goals", async () => {
    vi.mocked(get).mockResolvedValue({ exists: () => false } as never);

    await deleteTransactionAndGoalPurchase("uid-1", "ledger-1", "txn-air");

    expect(remove).toHaveBeenCalledExactlyOnceWith({
      path: "users/uid-1/budgetLedgerTransactions/ledger-1/txn-air",
    });
  });
});
