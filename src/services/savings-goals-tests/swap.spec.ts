import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("firebase/database", () => ({
  getDatabase: vi.fn(),
  push: vi.fn(),
  ref: vi.fn(),
  runTransaction: vi.fn(),
}));

vi.mock("@/lib/firebase/client", () => ({
  getClientApp: vi.fn(() => ({ name: "mock-app" })),
}));

import { runTransaction } from "firebase/database";

import { swapSavingsGoalPriorities } from "@/services/savings-goals";

type Updater = (
  current: Record<string, unknown> | null,
) => Record<string, Record<string, unknown>> | null | undefined;

const stored = {
  trip: { name: "Trip", targetAmount: 3000, priority: 1, kind: "multi" },
  buffer: { name: "Buffer", targetAmount: 900, priority: 2, kind: "multi" },
  car: { name: "Car", targetAmount: 500, priority: 3, kind: "multi" },
};

afterEach(() => {
  vi.resetAllMocks();
});

/** Swaps trip and buffer, and gives the transaction's update. */
async function swap(): Promise<Updater> {
  vi.mocked(runTransaction).mockResolvedValue({
    committed: true,
    snapshot: { exists: () => true },
  } as never);
  await swapSavingsGoalPriorities("uid-1", "ledger-1", "trip", "buffer");
  return vi.mocked(runTransaction).mock.calls[0]?.[1] as Updater;
}

describe("swapSavingsGoalPriorities", () => {
  it("writes both goals in one transaction", async () => {
    await swap();
    expect(runTransaction).toHaveBeenCalledOnce();
  });

  it("gives the first goal the second's priority", async () => {
    const updater = await swap();
    expect(updater(stored)?.["trip"]?.["priority"]).toBe(2);
  });

  it("gives the second goal the first's priority", async () => {
    const updater = await swap();
    expect(updater(stored)?.["buffer"]?.["priority"]).toBe(1);
  });

  it("leaves the other goals' priorities", async () => {
    const updater = await swap();
    expect(updater(stored)?.["car"]?.["priority"]).toBe(3);
  });

  it("writes nothing when one goal was deleted meanwhile", async () => {
    const updater = await swap();
    expect(
      updater({
        ...stored,
        buffer: {
          ...stored.buffer,
          closedAt: "2026-02-01",
          deletedAt: "2026-02-01",
        },
      }),
    ).toBeUndefined();
  });

  it("writes nothing when one goal was closed meanwhile", async () => {
    const updater = await swap();
    expect(
      updater({
        ...stored,
        buffer: { ...stored.buffer, closedAt: "2026-02-01" },
      }),
    ).toBeUndefined();
  });

  it("writes nothing when the first goal is gone", async () => {
    const updater = await swap();
    expect(updater({ buffer: stored.buffer, car: stored.car })).toBeUndefined();
  });

  it("writes nothing when the second goal is gone", async () => {
    const updater = await swap();
    expect(updater({ trip: stored.trip, car: stored.car })).toBeUndefined();
  });

  it("throws when the swap is refused", async () => {
    vi.mocked(runTransaction).mockResolvedValue({
      committed: false,
      snapshot: { exists: () => true },
    } as never);
    await expect(
      swapSavingsGoalPriorities("uid-1", "ledger-1", "trip", "buffer"),
    ).rejects.toThrow("Savings goals trip and buffer can't be swapped");
  });
});
