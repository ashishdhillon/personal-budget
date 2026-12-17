import { describe, expect, it } from "vitest";

import {
  fundingOf,
  makeDeposit,
  makeOpenGoal,
  recordConcert,
  reopenConcert,
} from "@/lib/goal-reopen-tests/fixtures";
import {
  type ClosedGoalPurchaseDelete,
  deleteTransactionCancellingPurchase,
} from "@/lib/transaction-delete";
import type { StoredUserData } from "@/lib/user-data";

/** Two deposits; a single-purchase goal ahead of a multi-purchase one. */
const NEVER_BOUGHT: StoredUserData = {
  budgetLedgerSavingsGoals: {
    fun: {
      concert: makeOpenGoal("Concert", "single", 150, 1),
      trip: makeOpenGoal("Trip", "multi", 900, 2),
    },
  },
  budgetLedgerTransactions: {
    fun: {
      "tx-feb": makeDeposit("2026-02-01", 500),
      "tx-mar": makeDeposit("2026-03-01", 300),
    },
  },
};

const BOUGHT = recordConcert(
  NEVER_BOUGHT,
  { amount: 145, date: "2026-02-21", description: "Front row", notes: "" },
  { purchaseId: "p1", transactionId: "tx-buy" },
  "2026-02-21",
);

function deleting(
  data: StoredUserData,
  transactionId: string,
  closedGoal?: ClosedGoalPurchaseDelete,
) {
  return deleteTransactionCancellingPurchase(data, {
    ledgerId: "fun",
    transactionId,
    deletedOn: "2026-04-01",
    closedGoal,
  });
}

describe("deleteTransactionCancellingPurchase — a single-purchase goal's expense", () => {
  it("leaves the goal as reopening it does", () => {
    expect(
      deleting(BOUGHT, "tx-buy").budgetLedgerSavingsGoals?.["fun"]?.["concert"],
    ).toEqual(
      reopenConcert(BOUGHT, "2026-04-01").data.budgetLedgerSavingsGoals?.[
        "fun"
      ]?.["concert"],
    );
  });

  it("stores everything as reopening it does", () => {
    expect(deleting(BOUGHT, "tx-buy")).toEqual(
      reopenConcert(BOUGHT, "2026-04-01").data,
    );
  });

  it("leaves every goal's funding as reopening it does", () => {
    expect(fundingOf(deleting(BOUGHT, "tx-buy"))).toEqual(
      fundingOf(reopenConcert(BOUGHT, "2026-04-01").data),
    );
  });

  it("reopens the goal with no closed period", () => {
    const concert = deleting(BOUGHT, "tx-buy").budgetLedgerSavingsGoals?.[
      "fun"
    ]?.["concert"];
    expect([concert?.closedAt, concert?.closedPeriods]).toEqual([
      undefined,
      undefined,
    ]);
  });

  it("removes the expense", () => {
    expect(
      deleting(BOUGHT, "tx-buy").budgetLedgerTransactions?.["fun"]?.["tx-buy"],
    ).toBeUndefined();
  });

  it("leaves a goal deleted since closed", () => {
    const deleted = structuredClone(BOUGHT);
    const concert = deleted.budgetLedgerSavingsGoals?.["fun"]?.["concert"];
    if (concert === undefined) throw new Error("No concert stored");
    concert.deletedAt = "2026-03-01";
    expect(
      deleting(deleted, "tx-buy").budgetLedgerSavingsGoals?.["fun"]?.["concert"]
        ?.closedAt,
    ).toBe(concert.closedAt);
  });
});

describe("deleteTransactionCancellingPurchase — deleting the goal too", () => {
  const concertOf = (data: StoredUserData) =>
    data.budgetLedgerSavingsGoals?.["fun"]?.["concert"];

  it("deletes the goal on the day of the delete", () => {
    expect(
      concertOf(deleting(BOUGHT, "tx-buy", "delete-goal"))?.deletedAt,
    ).toBe("2026-04-01");
  });

  it("keeps the day the goal closed", () => {
    expect(concertOf(deleting(BOUGHT, "tx-buy", "delete-goal"))?.closedAt).toBe(
      concertOf(BOUGHT)?.closedAt,
    );
  });

  it("removes the goal's purchase", () => {
    expect(
      concertOf(deleting(BOUGHT, "tx-buy", "delete-goal"))?.purchases,
    ).toEqual({});
  });

  it("gives the goal's funding back", () => {
    expect(
      fundingOf(deleting(BOUGHT, "tx-buy", "delete-goal")).funded["concert"],
    ).toBe(0);
  });

  it("removes the expense", () => {
    expect(
      deleting(BOUGHT, "tx-buy", "delete-goal").budgetLedgerTransactions?.[
        "fun"
      ]?.["tx-buy"],
    ).toBeUndefined();
  });
});

describe("deleteTransactionCancellingPurchase — other transactions", () => {
  const TRIP_BOUGHT: StoredUserData = {
    budgetLedgerSavingsGoals: {
      fun: {
        trip: {
          ...makeOpenGoal("Trip", "multi", 900, 1),
          closedAt: "2026-03-05",
          purchases: {
            flight: {
              amount: 400,
              date: "2026-03-05",
              transactionId: "tx-flight",
            },
            hotel: {
              amount: 200,
              date: "2026-03-05",
              transactionId: "tx-hotel",
            },
          },
        },
        broken: { name: "Broken" } as never,
      },
    },
    budgetLedgerTransactions: {
      fun: {
        "tx-feb": makeDeposit("2026-02-01", 500),
        "tx-flight": { ...makeDeposit("2026-03-05", 400), type: "expense" },
      },
    },
  };

  it("removes a multi-purchase goal's purchase", () => {
    expect(
      Object.keys(
        deleting(TRIP_BOUGHT, "tx-flight").budgetLedgerSavingsGoals?.["fun"]?.[
          "trip"
        ]?.purchases ?? {},
      ),
    ).toEqual(["hotel"]);
  });

  it("keeps a multi-purchase goal closed", () => {
    expect(
      deleting(TRIP_BOUGHT, "tx-flight").budgetLedgerSavingsGoals?.["fun"]?.[
        "trip"
      ]?.closedAt,
    ).toBe("2026-03-05");
  });

  it("leaves goals untouched for a transaction no purchase records", () => {
    expect(
      deleting(TRIP_BOUGHT, "tx-feb").budgetLedgerSavingsGoals?.["fun"],
    ).toEqual(TRIP_BOUGHT.budgetLedgerSavingsGoals?.["fun"]);
  });

  it("removes a transaction no purchase records", () => {
    expect(
      Object.keys(
        deleting(TRIP_BOUGHT, "tx-feb").budgetLedgerTransactions?.["fun"] ?? {},
      ),
    ).toEqual(["tx-flight"]);
  });

  it("keeps a multi-purchase goal closed when asked to", () => {
    expect(
      deleting(TRIP_BOUGHT, "tx-flight", "keep-closed")
        .budgetLedgerSavingsGoals?.["fun"]?.["trip"]?.closedAt,
    ).toBe("2026-03-05");
  });

  it("reopens a multi-purchase goal from the day of the delete", () => {
    const trip = deleting(TRIP_BOUGHT, "tx-flight", "reopen")
      .budgetLedgerSavingsGoals?.["fun"]?.["trip"];
    expect([trip?.closedAt, trip?.closedPeriods]).toEqual([
      undefined,
      { "2026-03-05": { closedAt: "2026-03-05", reopenedAt: "2026-04-01" } },
    ]);
  });

  it("removes the purchase of a multi-purchase goal it reopens", () => {
    expect(
      Object.keys(
        deleting(TRIP_BOUGHT, "tx-flight", "reopen").budgetLedgerSavingsGoals?.[
          "fun"
        ]?.["trip"]?.purchases ?? {},
      ),
    ).toEqual(["hotel"]);
  });
});
