import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getAdminDatabase } from "@/lib/firebase/admin";
import { firebaseToClosedMonth } from "@/lib/firebase/schema/closed-months";
import { firebaseToReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";
import { firebaseToReconciliation } from "@/lib/firebase/schema/reconciliations";
import { countedExpenses } from "@/lib/reconciliation/counted-expenses";
import { monthBounds } from "@/lib/reconciliation/ledger-month-figures";
import { deriveLiveMonth } from "@/server/data/live-month";
import { buildProfiles } from "@/server/test-user/staging-profiles";

vi.mock("@/lib/firebase/admin", () => ({ getAdminDatabase: vi.fn() }));

/** A record's entries in key order, as RTDB returns them. */
function inKeyOrder(value: unknown): unknown {
  return value === null || typeof value !== "object" || Array.isArray(value)
    ? value
    : Object.fromEntries(
        Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)),
      );
}

/** The value at `path` in `root`, or null, as RTDB reads it. */
function valueAt(root: unknown, path: string): unknown {
  let value: unknown = root;
  for (const key of path.split("/").filter(Boolean)) {
    if (value === null || typeof value !== "object") return null;
    value = (value as Record<string, unknown>)[key] ?? null;
  }
  return inKeyOrder(value ?? null);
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
// dates, so the clock is pinned to a date after the last of them.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-16T09:00:00.000Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

/** The expenses as they stood when the months closed. */
function asAtClose(
  expenses: ReturnType<
    typeof buildProfiles
  >["active"]["reconciliationExpenses"],
) {
  return {
    ...expenses,
    electric: { ...expenses.electric, name: "Electric", typicalAmount: 110 },
    rent: { ...expenses.rent, typicalAmount: 1750 },
  };
}

describe("the active profile's closed months", () => {
  const { reconciliationExpenses, reconciliations } = buildProfiles().active;
  const closedMonths = Object.entries(reconciliations).flatMap(
    ([month, record]) => ("closed" in record ? [{ month, record }] : []),
  );

  it.each(closedMonths)(
    "$month counts the bills its inputs give",
    ({ month, record }) => {
      const expenses = Object.entries(asAtClose(reconciliationExpenses)).map(
        ([id, data]) => firebaseToReconciliationExpense(id, data),
      );
      const stored = firebaseToReconciliation(month, record);
      expect(stored.closed?.expenses).toEqual(
        countedExpenses(stored.expenseAmounts, expenses),
      );
    },
  );

  it("hold the outcomes the engine works out from their inputs", async () => {
    const active = buildProfiles().active;
    const setup = {
      ...active,
      reconciliationExpenses: asAtClose(active.reconciliationExpenses),
    };
    vi.mocked(getAdminDatabase).mockReturnValue({
      ref: (path: string) => refAt({ users: { "uid-1": setup } }, path),
    } as never);
    const closed = Object.entries(active.reconciliations).flatMap(
      ([month, record]) =>
        "closed" in record
          ? [{ month, outcome: firebaseToClosedMonth(record.closed).outcome }]
          : [],
    );

    const live = await Promise.all(
      closed.map(async ({ month }) => {
        const bounds = monthBounds(month);
        if (!bounds) throw new Error(`Not a month: ${month}`);
        const { outcome } = await deriveLiveMonth("uid-1", month, bounds);
        return { month, outcome };
      }),
    );

    expect(closed).toEqual(live);
  });
});
