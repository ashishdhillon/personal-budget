import { describe, expect, it } from "vitest";

import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";
import { calculateReconciliation } from "@/lib/reconciliation/reconciliation-result";
import {
  makeInputs,
  rent,
} from "@/lib/reconciliation/reconciliation-result-tests/fixtures";

describe("calculateReconciliation — credit cards", () => {
  const cards = [{ id: "rewards", name: "Rewards Card" }];

  it("adds the statement to Short-term and pending charges to Reserve", () => {
    const outcome = calculateReconciliation(
      makeInputs({
        cardBalances: { rewards: { statementBalance: 500, totalBalance: 700 } },
        cards,
      }),
    );
    // Short-term is 1,000 + 1,600 rent + 500; Reserve is 2,000 + 200. Long-term
    // is what's left of 9,000 in cash after investing 200.
    expect(outcome.result?.tierTargets).toEqual({
      longTerm: 3500,
      reserve: 2200,
      shortTerm: 3100,
    });
  });

  it("counts an expense charged to the card only in the card's balances", () => {
    const outcome = calculateReconciliation(
      makeInputs({
        cardBalances: { rewards: { statementBalance: 500, totalBalance: 700 } },
        cards,
        expenses: [
          rent,
          {
            cardId: "rewards",
            id: "gym",
            name: "Gym",
            type: ReconciliationExpenseType.NotSetAside,
            typicalAmount: 40,
          },
        ],
      }),
    );
    expect(outcome.result?.tierTargets.shortTerm).toBe(3100);
  });

  it("counts a card balance toward the cash gap", () => {
    // Needs 3,100 short-term, 2,200 reserve and the ledgers' 100, with 4,800
    // left after investing 200.
    const outcome = calculateReconciliation(
      makeInputs({
        accountBalances: { checking: 3000, mm: 1000, savings: 1000 },
        cardBalances: { rewards: { statementBalance: 500, totalBalance: 700 } },
        cards,
      }),
    );
    expect(outcome.result?.cashGap).toBe(600);
  });

  it("never counts a card balance as cash", () => {
    const outcome = calculateReconciliation(
      makeInputs({
        cardBalances: { rewards: { statementBalance: 500, totalBalance: 700 } },
        cards,
      }),
    );
    expect(outcome.result?.cashBalances).toEqual({
      longTerm: 5000,
      reserve: 1000,
      shortTerm: 3000,
    });
  });

  it("needs only the statement balance, counting a blank total as it", () => {
    const outcome = calculateReconciliation(
      makeInputs({
        cardBalances: { rewards: { statementBalance: 500 } },
        cards,
      }),
    );
    expect(outcome.missingCardIds).toEqual([]);
  });

  it("gives no result while a card balance is missing", () => {
    const outcome = calculateReconciliation(
      makeInputs({
        cardBalances: { rewards: { totalBalance: 500 } },
        cards,
      }),
    );
    expect(outcome.result).toBeUndefined();
  });

  it("reports the card with a balance missing", () => {
    const outcome = calculateReconciliation(
      makeInputs({
        cardBalances: { rewards: { totalBalance: 500 } },
        cards,
      }),
    );
    expect(outcome.missingCardIds).toEqual(["rewards"]);
  });
});
