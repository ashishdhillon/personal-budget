import { describe, expect, it } from "vitest";

import type { StoredUserData } from "@/lib/goal-move-with-funding";
import {
  fundingOf,
  makeDeposit,
  makeOpenGoal,
  recordConcert,
  reopenConcert,
} from "@/lib/goal-reopen-tests/fixtures";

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

const PURCHASE = {
  amount: 145,
  date: "2026-02-21",
  description: "Front row",
  notes: "Gate B",
};

const BOUGHT = recordConcert(
  NEVER_BOUGHT,
  PURCHASE,
  { purchaseId: "p1", transactionId: "tx-buy" },
  "2026-02-21",
);

describe("reopenGoalCancellingPurchase — a full goal's funding", () => {
  it("re-derives the ledger as if the purchase had never been made", () => {
    expect(fundingOf(reopenConcert(BOUGHT, "2026-04-01").data)).toEqual(
      fundingOf(NEVER_BOUGHT),
    );
  });

  it("restores every goal's funding once the purchase is recorded again on its day", () => {
    const { data, cancelled } = reopenConcert(BOUGHT, "2026-04-01");
    const again = recordConcert(
      data,
      cancelled,
      { purchaseId: "p2", transactionId: "tx-again" },
      "2026-04-01",
    );
    expect(fundingOf(again)).toEqual(fundingOf(BOUGHT));
  });
});
