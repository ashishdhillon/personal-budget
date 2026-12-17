import { describe, expect, it } from "vitest";

import {
  closedMonthToFirebase,
  firebaseToClosedMonth,
} from "@/lib/firebase/schema/closed-months";
import {
  makeClosedMonth,
  makeReconciliationResult,
  makeTradeBreakdown,
} from "@/lib/reconciliation/fixtures";

/** The paths of every undefined value in `value`, which RTDB refuses. */
function undefinedPaths(value: unknown, path = ""): string[] {
  if (value === undefined) return [path];
  if (value === null || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([key, v]) =>
    undefinedPaths(v, `${path}/${key}`),
  );
}

// RTDB stores no undefined value and drops every empty list or object.
function withoutEmpty(value: unknown): unknown {
  if (Array.isArray(value)) {
    const items = value.map(withoutEmpty).filter((v) => v !== undefined);
    return items.length === 0 ? undefined : items;
  }
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value)
      .map(([key, v]) => [key, withoutEmpty(v)] as const)
      .filter(([, v]) => v !== undefined);
    return entries.length === 0 ? undefined : Object.fromEntries(entries);
  }
  return value;
}

function throughRtdb(value: unknown): unknown {
  return withoutEmpty(JSON.parse(JSON.stringify(value)));
}

describe("closedMonthToFirebase", () => {
  it("reads back as the month it wrote", () => {
    const closed = makeClosedMonth();
    expect(
      firebaseToClosedMonth(throughRtdb(closedMonthToFirebase(closed))),
    ).toEqual(closed);
  });

  it("reads back a month that closed without a result", () => {
    const closed = makeClosedMonth({
      outcome: {
        completeness: { isComplete: false, missingAccountIds: ["account-a"] },
        estimatedExpenseIds: [],
        holdingsNeeded: false,
        missingCardIds: [],
        missingHoldingIds: [],
        result: undefined,
      },
    });
    expect(
      firebaseToClosedMonth(throughRtdb(closedMonthToFirebase(closed))),
    ).toEqual(closed);
  });

  it("writes no undefined value for a month without ledgers", () => {
    const closed = makeClosedMonth();
    const result = makeReconciliationResult({
      trade: makeTradeBreakdown({ ledgerTarget: undefined }),
    });
    expect(
      undefinedPaths(
        closedMonthToFirebase({
          ...closed,
          outcome: { ...closed.outcome, result },
        }),
      ),
    ).toEqual([]);
  });

  it("writes no undefined value for a month without a result", () => {
    const closed = makeClosedMonth();
    expect(
      undefinedPaths(
        closedMonthToFirebase({
          ...closed,
          outcome: { ...closed.outcome, result: undefined },
        }),
      ),
    ).toEqual([]);
  });

  it("writes no undefined value for an account without a balance", () => {
    const written = closedMonthToFirebase(
      makeClosedMonth({ accounts: [{ id: "account-a", name: "Checking" }] }),
    );
    expect(written.accounts?.[0]).toEqual({
      id: "account-a",
      name: "Checking",
    });
  });

  it("stores the estimated flag only on an estimated bill", () => {
    expect(closedMonthToFirebase(makeClosedMonth()).expenses).toEqual([
      { amount: 1900, id: "rent", name: "Rent" },
      { amount: 95, estimated: true, id: "electric", name: "Electric" },
    ]);
  });
});

describe("firebaseToClosedMonth", () => {
  it("reads lists RTDB dropped as empty", () => {
    const stored = throughRtdb(
      closedMonthToFirebase(
        makeClosedMonth({ cards: [], expenses: [], holdings: [] }),
      ),
    );
    expect(firebaseToClosedMonth(stored).cards).toEqual([]);
  });

  it("refuses a snapshot without its outcome", () => {
    expect(() =>
      firebaseToClosedMonth({
        ...closedMonthToFirebase(makeClosedMonth()),
        outcome: undefined,
      }),
    ).toThrow();
  });
});
