import { describe, expect, it } from "vitest";

import { makeReconciliation } from "@/lib/reconciliation/fixtures";
import {
  ALREADY_INVESTED_KEY,
  amountKey,
  cardBalanceKey,
  shownInputs,
  toPatch,
} from "@/lib/reconciliation/input-fields";

describe("toPatch", () => {
  it("puts an amount under its group", () => {
    expect(toPatch({ [amountKey("holdingBalances", "h1")]: 4000 })).toEqual({
      holdingBalances: { h1: 4000 },
    });
  });

  it("clears a blank input", () => {
    expect(toPatch({ [amountKey("expenseAmounts", "e1")]: undefined })).toEqual(
      { expenseAmounts: { e1: null } },
    );
  });

  it("puts both of a card's balances under the card", () => {
    expect(
      toPatch({
        [cardBalanceKey("c1", "statementBalance")]: 310,
        [cardBalanceKey("c1", "totalBalance")]: undefined,
      }),
    ).toEqual({
      cardBalances: { c1: { statementBalance: 310, totalBalance: null } },
    });
  });

  it("sets the amount already invested", () => {
    expect(toPatch({ [ALREADY_INVESTED_KEY]: 40 })).toEqual({
      alreadyInvestedThisMonth: 40,
    });
  });
});

describe("shownInputs", () => {
  it("shows the stored inputs when nothing is edited", () => {
    expect(
      shownInputs(makeReconciliation({ accountBalances: { a1: 5 } }), {})
        .accountBalances,
    ).toEqual({ a1: 5 });
  });

  it("shows an edit over the stored value", () => {
    expect(
      shownInputs(makeReconciliation({ accountBalances: { a1: 5 } }), {
        [amountKey("accountBalances", "a1")]: 7,
      }).accountBalances,
    ).toEqual({ a1: 7 });
  });

  it("shows a cleared input as blank", () => {
    expect(
      shownInputs(makeReconciliation({ holdingBalances: { h1: 5 } }), {
        [amountKey("holdingBalances", "h1")]: undefined,
      }).holdingBalances,
    ).toEqual({ h1: undefined });
  });

  it("keeps a card's other stored balance beside an edit of one", () => {
    expect(
      shownInputs(
        makeReconciliation({
          cardBalances: { c1: { statementBalance: 310, totalBalance: 450 } },
        }),
        { [cardBalanceKey("c1", "totalBalance")]: 500 },
      ).cardBalances,
    ).toEqual({ c1: { statementBalance: 310, totalBalance: 500 } });
  });

  it("shows nothing entered for a month with no stored inputs", () => {
    expect(shownInputs(undefined, {})).toEqual({
      accountBalances: {},
      alreadyInvested: undefined,
      cardBalances: {},
      expenseAmounts: {},
      holdingBalances: {},
    });
  });
});
