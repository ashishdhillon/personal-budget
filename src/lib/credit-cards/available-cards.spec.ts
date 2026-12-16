import { describe, expect, it } from "vitest";

import {
  availableCardId,
  unlinkMissingCards,
} from "@/lib/credit-cards/available-cards";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";

const cards = [{ id: "rewards", name: "Rewards Card" }];

describe("availableCardId", () => {
  it.each([
    ["keeps a card that exists", "rewards", cards, "rewards"],
    ["drops a card that doesn't exist", "gone", cards, undefined],
    ["keeps any card until the cards load", "gone", undefined, "gone"],
    ["leaves no card as no card", undefined, cards, undefined],
  ])("%s", (_name, cardId, loaded, expected) => {
    expect(availableCardId(cardId, loaded)).toBe(expected);
  });
});

describe("unlinkMissingCards", () => {
  const gym = {
    cardId: "gone",
    id: "e1",
    name: "Gym",
    type: ReconciliationExpenseType.NotSetAside,
    typicalAmount: 40,
  };

  it("counts an expense charged to a missing card toward Short-term", () => {
    expect(unlinkMissingCards([gym], cards)).toEqual([
      {
        ...gym,
        cardId: undefined,
        type: ReconciliationExpenseType.StatementBalance,
      },
    ]);
  });

  it("keeps the type of an older expense with no card", () => {
    const older = {
      ...gym,
      cardId: undefined,
      type: ReconciliationExpenseType.RunningBalance,
    };
    expect(unlinkMissingCards([older], cards)).toEqual([older]);
  });
});
