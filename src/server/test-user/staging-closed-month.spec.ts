import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getAdminDatabase } from "@/lib/firebase/admin";
import { firebaseToClosedMonth } from "@/lib/firebase/schema/closed-months";
import { monthBounds } from "@/lib/reconciliation/ledger-month-figures";
import { deriveLiveMonth } from "@/server/data/live-month";
import { buildProfiles } from "@/server/test-user/staging-profiles";

vi.mock("@/lib/firebase/admin", () => ({ getAdminDatabase: vi.fn() }));

/** The value at `path` in `root`, or null, as RTDB reads it. */
function valueAt(root: unknown, path: string): unknown {
  let value: unknown = root;
  for (const key of path.split("/").filter(Boolean)) {
    if (value === null || typeof value !== "object") return null;
    value = (value as Record<string, unknown>)[key] ?? null;
  }
  return value ?? null;
}

function refAt(root: unknown, path: string): unknown {
  return {
    child: (child: string) => refAt(root, `${path}/${child}`),
    get: () => {
      const value = valueAt(root, path);
      return Promise.resolve({
        exists: () => value !== null,
        val: () => value,
      });
    },
  };
}

// The seed's months follow the clock, and its ledger transactions have fixed
// dates, so the closed month is pinned to one after the last of them.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-16T09:00:00.000Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the active profile's closed month", () => {
  it("holds the outcome the engine works out from its inputs", async () => {
    const active = buildProfiles().active;
    const [month, stored] = Object.entries(active.reconciliations).find(
      ([, record]) => "closed" in record,
    ) ?? ["", {}];
    // The setup as it stood when the month closed.
    const setup = structuredClone(active);
    setup.reconciliationExpenses.electric.typicalAmount = 110;
    setup.reconciliationExpenses.rent.typicalAmount = 1750;
    vi.mocked(getAdminDatabase).mockReturnValue({
      ref: (path: string) => refAt({ users: { "uid-1": setup } }, path),
    } as never);
    const bounds = monthBounds(month);
    if (!bounds) throw new Error(`No closed month: ${month}`);

    const live = await deriveLiveMonth("uid-1", month, bounds);

    expect(firebaseToClosedMonth(stored.closed).outcome).toEqual(live.outcome);
  });
});
