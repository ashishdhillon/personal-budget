import { describe, expect, it } from "vitest";

import {
  type ReconciliationExpense,
  ReconciliationExpenseType,
} from "@/lib/firebase/schema/reconciliation-expenses";
import {
  fixedAmountsChanged,
  hasFixedAmount,
  withFixedAmounts,
  withoutFixedAmounts,
} from "@/lib/reconciliation/fixed-expenses";

function makeExpense(
  overrides: Partial<ReconciliationExpense> = {},
): ReconciliationExpense {
  return {
    id: "rent",
    isFixed: true,
    name: "Rent",
    type: ReconciliationExpenseType.StatementBalance,
    typicalAmount: 1800,
    ...overrides,
  };
}

const electric = makeExpense({
  id: "electric",
  isFixed: undefined,
  typicalAmount: 120,
});

describe("hasFixedAmount", () => {
  it.each([
    ["a fixed expense", {}, true],
    [
      "a fixed expense counted in Reserve",
      { type: ReconciliationExpenseType.RunningBalance },
      true,
    ],
    ["a varying expense", { isFixed: false }, false],
    ["an expense saved before the setting", { isFixed: undefined }, false],
    [
      "an expense charged to a card",
      { type: ReconciliationExpenseType.NotSetAside },
      false,
    ],
  ])("for %s", (_name, overrides, expected) => {
    expect(hasFixedAmount(makeExpense(overrides))).toBe(expected);
  });
});

describe("withFixedAmounts", () => {
  it("adds a fixed expense's amount", () => {
    expect(withFixedAmounts({}, [makeExpense()])).toEqual({ rent: 1800 });
  });

  it("replaces an older amount with the current one", () => {
    expect(withFixedAmounts({ rent: 1700 }, [makeExpense()])).toEqual({
      rent: 1800,
    });
  });

  it("keeps the amount a past month was saved with", () => {
    expect(withFixedAmounts({}, [makeExpense()], { rent: 1700 })).toEqual({
      rent: 1700,
    });
  });

  it("uses the current amount when none was saved", () => {
    expect(withFixedAmounts({}, [makeExpense()], { electric: 95 })).toEqual({
      rent: 1800,
    });
  });

  it("leaves a varying expense as entered", () => {
    expect(withFixedAmounts({ electric: 95 }, [electric])).toEqual({
      electric: 95,
    });
  });

  it("doesn't fill in a varying expense", () => {
    expect(withFixedAmounts({}, [electric])).toEqual({});
  });
});

describe("withoutFixedAmounts", () => {
  it("leaves out only the fixed expenses' amounts", () => {
    expect(
      withoutFixedAmounts({ electric: 95, rent: 1700 }, [
        electric,
        makeExpense(),
      ]),
    ).toEqual({ electric: 95 });
  });
});

describe("fixedAmountsChanged", () => {
  it.each([
    ["the saved amount is the same", { rent: 1800 }, false],
    ["the saved amount differs", { rent: 1700 }, true],
    ["no amount was saved", {}, true],
  ])("when %s", (_name, savedAmounts: Record<string, number>, expected) => {
    expect(fixedAmountsChanged(savedAmounts, [makeExpense()])).toBe(expected);
  });

  it("ignores varying expenses", () => {
    expect(fixedAmountsChanged({ electric: 95 }, [electric])).toBe(false);
  });
});
