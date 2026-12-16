import { describe, expect, it } from "vitest";

import type { StoredUserData } from "@/lib/goal-move-with-funding";
import {
  fundingOf,
  makeDeposit,
  makeOpenGoal,
  recordConcert,
  reopenConcert,
} from "@/lib/goal-reopen-tests/fixtures";

/**
 * The concert is under target throughout. Its purchase is recorded on Feb 25
 * (backdated to Feb 21) and undone by reopening on Apr 1, with a deposit in
 * between, on Mar 1, and one after, on May 1.
 */
function ledger(deposits: Record<string, number>): StoredUserData {
  return {
    budgetLedgerSavingsGoals: {
      fun: {
        concert: makeOpenGoal("Concert", "single", 600, 1),
        trip: makeOpenGoal("Trip", "multi", 900, 2),
        car: makeOpenGoal("Car", "multi", 900, 3),
      },
    },
    budgetLedgerTransactions: {
      fun: Object.fromEntries(
        Object.entries(deposits).map(([date, amount]) => [
          `tx-${date}`,
          makeDeposit(date, amount),
        ]),
      ),
    },
  };
}

const PURCHASE = {
  amount: 100,
  date: "2026-02-21",
  description: "Balcony",
  notes: "",
};

function bought(deposits: Record<string, number>) {
  return recordConcert(
    ledger(deposits),
    PURCHASE,
    { purchaseId: "p1", transactionId: "tx-buy" },
    "2026-02-25",
  );
}

function undone(deposits: Record<string, number>) {
  return reopenConcert(bought(deposits), "2026-04-01").data;
}

/** What each goal took from the deposits after February's. */
function takenAfterFebruary(deposits: Record<string, number>) {
  const before = fundingOf(undone({ "2026-02-01": 300 })).funded;
  const after = fundingOf(undone({ "2026-02-01": 300, ...deposits })).funded;
  return Object.fromEntries(
    Object.entries(after).map(([id, amount]) => [
      id,
      amount - (before[id] ?? 0),
    ]),
  );
}

describe("reopenGoalCancellingPurchase — ranks", () => {
  it("puts the goal back at the priority it closed with", () => {
    const goals = undone({ "2026-02-01": 300 }).budgetLedgerSavingsGoals?.[
      "fun"
    ];
    expect([
      goals?.["concert"]?.priority,
      goals?.["trip"]?.priority,
      goals?.["car"]?.priority,
    ]).toEqual([1, 2, 3]);
  });

  it("ranks it alongside the goal that took its place between the recording and the reopening", () => {
    const taken = takenAfterFebruary({ "2026-03-01": 300 });
    expect(taken["concert"]).toBe(taken["trip"]);
  });

  it("ranks it ahead of that goal again from the reopening", () => {
    const taken = takenAfterFebruary({ "2026-05-01": 300 });
    expect(taken["concert"]).toBeGreaterThan(taken["trip"] ?? 0);
  });

  it("restores every goal's funding once the purchase is recorded again on its day", () => {
    const deposits = {
      "2026-02-01": 300,
      "2026-03-01": 300,
      "2026-05-01": 300,
    };
    const { data, cancelled } = reopenConcert(bought(deposits), "2026-04-01");
    const again = recordConcert(
      data,
      cancelled,
      { purchaseId: "p2", transactionId: "tx-again" },
      "2026-04-01",
    );
    expect(fundingOf(again)).toEqual(fundingOf(bought(deposits)));
  });

  it("restores every goal's funding when the purchase is recorded again weeks after the reopen", () => {
    const deposits = {
      "2026-02-01": 300,
      "2026-03-01": 300,
      "2026-04-10": 300,
      "2026-05-01": 300,
    };
    const { data, cancelled } = reopenConcert(bought(deposits), "2026-04-01");
    const again = recordConcert(
      data,
      cancelled,
      { purchaseId: "p2", transactionId: "tx-again" },
      "2026-04-20",
    );
    expect(fundingOf(again)).toEqual(fundingOf(bought(deposits)));
  });
});
