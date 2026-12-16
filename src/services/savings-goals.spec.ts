import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("firebase/database", () => ({
  getDatabase: vi.fn(),
  ref: vi.fn(),
  get: vi.fn(),
  set: vi.fn(),
  update: vi.fn(),
  push: vi.fn(),
  remove: vi.fn(),
  runTransaction: vi.fn(),
}));

vi.mock("@/lib/firebase/client", () => ({
  getClientApp: vi.fn(() => ({ name: "mock-app" })),
}));

import {
  get,
  getDatabase,
  push,
  ref,
  remove,
  runTransaction,
  set,
  update,
} from "firebase/database";

import {
  changeLedgerGoals,
  createSavingsGoal,
  deleteSavingsGoal,
  getSavingsGoals,
  updateSavingsGoal,
} from "@/services/savings-goals";

const mockDb = { type: "mock-db" };
const mockRef = { type: "mock-ref" };

beforeEach(() => {
  vi.mocked(getDatabase).mockReturnValue(mockDb as never);
  vi.mocked(ref).mockReturnValue(mockRef as never);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("getSavingsGoals", () => {
  it("returns an empty array when no data exists", async () => {
    vi.mocked(get).mockResolvedValue({ exists: () => false } as never);
    const result = await getSavingsGoals("uid-1", "ledger-1");
    expect(result).toEqual([]);
  });

  it("returns mapped goals when data exists", async () => {
    vi.mocked(get).mockResolvedValue({
      exists: () => true,
      val: () => ({
        "goal-1": {
          name: "Emergency Fund",
          targetAmount: 5000,
          fundedAmount: 1000,
          priority: 1,
        },
      }),
    } as never);
    const result = await getSavingsGoals("uid-1", "ledger-1");
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: "goal-1",
      ledgerId: "ledger-1",
      name: "Emergency Fund",
      targetAmount: 5000,
      fundedAmount: 1000,
      priority: 1,
      kind: "single",
      purchases: [],
    });
  });
});

describe("createSavingsGoal", () => {
  it("pushes to firebase and returns the new goal", async () => {
    const newRef = { key: "goal-new", type: "new-ref" };
    vi.mocked(push).mockReturnValue(newRef as never);
    vi.mocked(set).mockResolvedValue(undefined);

    const result = await createSavingsGoal("uid-1", "ledger-1", {
      name: "Vacation",
      targetAmount: 2000,
      fundedAmount: 0,
      priority: 2,
      kind: "single",
      purchases: [],
    });

    expect(push).toHaveBeenCalledWith(mockRef);
    expect(set).toHaveBeenCalled();
    expect(result.id).toBe("goal-new");
    expect(result.name).toBe("Vacation");
  });

  it("throws when the new ref has no key", async () => {
    vi.mocked(push).mockReturnValue({ key: null } as never);
    await expect(
      createSavingsGoal("uid-1", "ledger-1", {
        name: "Vacation",
        targetAmount: 2000,
        fundedAmount: 0,
        priority: 2,
        kind: "single",
        purchases: [],
      }),
    ).rejects.toThrow("Failed to generate savings goal key");
  });
});

describe("updateSavingsGoal", () => {
  it("calls update with the partial fields", async () => {
    vi.mocked(update).mockResolvedValue(undefined);
    await updateSavingsGoal("uid-1", "ledger-1", "goal-1", {
      fundedAmount: 500,
    });
    expect(update).toHaveBeenCalledWith(mockRef, { fundedAmount: 500 });
  });
});

describe("deleteSavingsGoal", () => {
  it("calls remove on the goal ref", async () => {
    vi.mocked(remove).mockResolvedValue(undefined);
    await deleteSavingsGoal("uid-1", "ledger-1", "goal-1");
    expect(remove).toHaveBeenCalledWith(mockRef);
  });
});

describe("changeLedgerGoals", () => {
  type Updater = (
    current: Record<string, unknown> | null,
  ) => Record<string, Record<string, unknown>> | null | undefined;

  const stored = {
    trip: {
      name: "Trip",
      targetAmount: 3000,
      fundedAmount: 900,
      priority: 1,
      kind: "multi",
      closedAt: "2026-04-01",
      futureField: "kept",
      purchases: { p1: { amount: 400, date: "2026-03-09", note: "kept" } },
    },
    broken: { name: "Broken" },
  };

  async function capturedUpdater(
    change: Parameters<typeof changeLedgerGoals>[2],
    removedId?: string,
  ): Promise<Updater> {
    vi.mocked(runTransaction).mockResolvedValue({
      committed: true,
      snapshot: { exists: () => true },
    } as never);
    await changeLedgerGoals("uid-1", "ledger-1", change, removedId);
    return vi.mocked(runTransaction).mock.calls[0]?.[1] as Updater;
  }

  it("keeps fields the app does not know", async () => {
    const updater = await capturedUpdater((goals) => goals);
    expect(updater(stored)?.["trip"]?.["futureField"]).toBe("kept");
  });

  it("keeps purchase fields the app does not know", async () => {
    const updater = await capturedUpdater((goals) => goals);
    const purchases = updater(stored)?.["trip"]?.["purchases"] as Record<
      string,
      Record<string, unknown>
    >;
    expect(purchases["p1"]?.["note"]).toBe("kept");
  });

  it("removes a field the change cleared", async () => {
    const updater = await capturedUpdater((goals) =>
      goals.map(({ closedAt: _closedAt, ...goal }) => goal),
    );
    expect(updater(stored)?.["trip"]?.["closedAt"]).toBeUndefined();
  });

  it("leaves a goal it cannot read as stored", async () => {
    const updater = await capturedUpdater((goals) => goals);
    expect(updater(stored)?.["broken"]).toEqual({ name: "Broken" });
  });

  it("drops a goal it cannot read when that goal is being removed", async () => {
    const updater = await capturedUpdater((goals) => goals, "broken");
    expect(updater(stored)?.["broken"]).toBeUndefined();
  });

  it("reports that nothing was saved when the change declines", async () => {
    vi.mocked(runTransaction).mockResolvedValue({
      committed: false,
      snapshot: { exists: () => true },
    } as never);
    expect(await changeLedgerGoals("uid-1", "ledger-1", () => undefined)).toBe(
      false,
    );
  });
});
