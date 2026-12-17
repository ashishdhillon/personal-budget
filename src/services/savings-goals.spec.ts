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

import { get, getDatabase, push, ref, runTransaction } from "firebase/database";

import { todayCalendarDay } from "@/lib/calendar-day";
import {
  changeLedgerGoals,
  createSavingsGoal,
  deleteSavingsGoalAndReorder,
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
      priority: 1,
      kind: "single",
      purchases: [],
      closedPeriods: [],
    });
  });
});

describe("createSavingsGoal", () => {
  const input: Parameters<typeof createSavingsGoal>[2] = {
    name: "Vacation",
    targetAmount: 2000,
    kind: "single",
    purchases: [],
  };

  /**
   * Runs the transaction's update on each pass in turn, as Firebase does
   * when the server turns a pass down, and commits the last one.
   */
  function storing(...passes: (Record<string, unknown> | null)[]) {
    const written: unknown[] = [];
    vi.mocked(push).mockReturnValue({ key: "goal-new" } as never);
    vi.mocked(runTransaction).mockImplementation((_ref, apply) => {
      for (const pass of passes) written.push(apply(pass));
      return Promise.resolve({ committed: true } as never);
    });
    return written;
  }

  const stored = {
    a: { name: "A", targetAmount: 100, priority: 1 },
    b: { name: "B", targetAmount: 100, priority: 2 },
    closed: {
      name: "Closed",
      targetAmount: 100,
      priority: 3,
      closedAt: "2026-01-05",
    },
    unreadable: { bogus: true },
  };

  it("returns the new goal", async () => {
    storing(null);
    const result = await createSavingsGoal("uid-1", "ledger-1", input);
    expect([result.id, result.name]).toEqual(["goal-new", "Vacation"]);
  });

  it("starts the goal's funding today", async () => {
    storing(null);
    const result = await createSavingsGoal("uid-1", "ledger-1", input);
    expect(result.createdAt).toBe(todayCalendarDay());
  });

  it("puts the goal after the open goals stored", async () => {
    storing(stored);
    const result = await createSavingsGoal("uid-1", "ledger-1", input);
    expect(result.priority).toBe(3);
  });

  it("puts the goal after goals that arrive only on a retry", async () => {
    storing(null, stored);
    const result = await createSavingsGoal("uid-1", "ledger-1", input);
    expect(result.priority).toBe(3);
  });

  it("stores the goal at that priority", async () => {
    const written = storing(stored);
    await createSavingsGoal("uid-1", "ledger-1", input);
    expect(written[0]).toMatchObject({ "goal-new": { priority: 3 } });
  });

  it("keeps the goals stored, even ones it can't read", async () => {
    const written = storing(stored);
    await createSavingsGoal("uid-1", "ledger-1", input);
    expect(written[0]).toMatchObject(stored);
  });

  it("makes the first goal of an empty ledger first", async () => {
    storing(null);
    const result = await createSavingsGoal("uid-1", "ledger-1", input);
    expect(result.priority).toBe(1);
  });

  it("waits for the server before showing the goal", async () => {
    storing(null);
    await createSavingsGoal("uid-1", "ledger-1", input);
    expect(vi.mocked(runTransaction).mock.calls[0]?.[2]).toEqual({
      applyLocally: false,
    });
  });

  it("throws when the save is not committed", async () => {
    vi.mocked(push).mockReturnValue({ key: "goal-new" } as never);
    vi.mocked(runTransaction).mockImplementation((_ref, apply) => {
      apply(stored);
      return Promise.resolve({ committed: false } as never);
    });
    await expect(createSavingsGoal("uid-1", "ledger-1", input)).rejects.toThrow(
      "Failed to save savings goal",
    );
  });

  it("throws when the new ref has no key", async () => {
    vi.mocked(push).mockReturnValue({ key: null } as never);
    await expect(createSavingsGoal("uid-1", "ledger-1", input)).rejects.toThrow(
      "Failed to generate savings goal key",
    );
  });
});

describe("updateSavingsGoal", () => {
  type GoalsUpdater = (
    current: Record<string, unknown> | null,
  ) => Record<string, Record<string, unknown>> | null | undefined;

  const storedGoal = {
    name: "Trip",
    targetAmount: 3000,
    priority: 1,
    kind: "multi",
  };

  async function updatePriority(): Promise<GoalsUpdater> {
    vi.mocked(runTransaction).mockResolvedValue({
      committed: true,
      snapshot: { exists: () => true },
    } as never);
    await updateSavingsGoal("uid-1", "ledger-1", "trip", { priority: 3 });
    return vi.mocked(runTransaction).mock.calls[0]?.[1] as GoalsUpdater;
  }

  it("saves the changed fields", async () => {
    const updater = await updatePriority();
    expect(updater({ trip: storedGoal })?.["trip"]?.["priority"]).toBe(3);
  });

  it("applies a new priority from today on", async () => {
    const updater = await updatePriority();
    expect(updater({ trip: storedGoal })?.["trip"]?.["priorSettings"]).toEqual({
      [todayCalendarDay()]: { priority: 1, targetAmount: 3000 },
    });
  });

  it("throws when the goal no longer exists", async () => {
    vi.mocked(runTransaction).mockResolvedValue({
      committed: false,
      snapshot: { exists: () => true },
    } as never);
    await expect(
      updateSavingsGoal("uid-1", "ledger-1", "trip", { priority: 3 }),
    ).rejects.toThrow("Savings goal trip no longer exists");
  });

  it("leaves a deleted goal untouched", async () => {
    const updater = await updatePriority();
    expect(
      updater({
        trip: {
          ...storedGoal,
          closedAt: "2026-03-09",
          deletedAt: "2026-03-09",
        },
      }),
    ).toBeUndefined();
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

  it("reports a change that removed the last goal as saved", async () => {
    vi.mocked(runTransaction).mockImplementation((_ref, apply) => {
      apply({ broken: { name: "Broken" } });
      return Promise.resolve({
        committed: true,
        snapshot: { exists: () => false },
      } as never);
    });
    expect(
      await changeLedgerGoals("uid-1", "ledger-1", (goals) => goals, "broken"),
    ).toBe(true);
  });

  it("reports nothing saved when it found nothing stored", async () => {
    vi.mocked(runTransaction).mockImplementation((_ref, apply) => {
      apply(null);
      return Promise.resolve({
        committed: true,
        snapshot: { exists: () => false },
      } as never);
    });
    expect(await changeLedgerGoals("uid-1", "ledger-1", (goals) => goals)).toBe(
      false,
    );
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

describe("deleteSavingsGoalAndReorder", () => {
  type GoalsUpdater = (
    current: Record<string, unknown> | null,
  ) => Record<string, Record<string, unknown>> | null | undefined;

  const stored = {
    trip: { name: "Trip", targetAmount: 3000, priority: 1, kind: "multi" },
    buffer: { name: "Buffer", targetAmount: 900, priority: 2, kind: "multi" },
  };

  async function deleteTrip(): Promise<GoalsUpdater> {
    vi.mocked(runTransaction).mockResolvedValue({
      committed: true,
      snapshot: { exists: () => true },
    } as never);
    await deleteSavingsGoalAndReorder("uid-1", "ledger-1", "trip");
    return vi.mocked(runTransaction).mock.calls[0]?.[1] as GoalsUpdater;
  }

  it("keeps the goal, deleted and closed as of today", async () => {
    const updater = await deleteTrip();
    expect(updater(stored)?.["trip"]).toMatchObject({
      closedAt: todayCalendarDay(),
      deletedAt: todayCalendarDay(),
    });
  });

  it("keeps the day a closed goal closed", async () => {
    const updater = await deleteTrip();
    expect(
      updater({ trip: { ...stored.trip, closedAt: "2026-01-02" } })?.["trip"]?.[
        "closedAt"
      ],
    ).toBe("2026-01-02");
  });

  it("closes up the open goals' priorities", async () => {
    const updater = await deleteTrip();
    expect(updater(stored)?.["buffer"]?.["priority"]).toBe(1);
  });

  it("leaves a goal deleted already as it was deleted", async () => {
    const updater = await deleteTrip();
    expect(
      updater({
        ...stored,
        trip: {
          ...stored.trip,
          closedAt: "2026-01-02",
          deletedAt: "2026-01-02",
        },
      }),
    ).toBeUndefined();
  });

  it("throws when the delete is declined", async () => {
    vi.mocked(runTransaction).mockResolvedValue({
      committed: false,
      snapshot: { exists: () => true },
    } as never);
    await expect(
      deleteSavingsGoalAndReorder("uid-1", "ledger-1", "trip"),
    ).rejects.toThrow("Savings goal trip no longer exists");
  });

  it("closes up the open goals' priorities from today", async () => {
    const updater = await deleteTrip();
    expect(updater(stored)?.["buffer"]?.["priorSettings"]).toEqual({
      [todayCalendarDay()]: { priority: 2, targetAmount: 900 },
    });
  });
});
