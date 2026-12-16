import { describe, expect, it } from "vitest";

import {
  type ReconciliationExpense,
  ReconciliationExpenseType,
} from "@/lib/firebase/schema/reconciliation-expenses";
import { findEstimatedExpenseIds } from "@/lib/reconciliation/estimated-expenses";

function makeExpense(
  id: string,
  overrides: Partial<ReconciliationExpense> = {},
): ReconciliationExpense {
  return {
    id,
    name: `Expense ${id}`,
    type: ReconciliationExpenseType.StatementBalance,
    typicalAmount: 100,
    ...overrides,
  };
}

describe("findEstimatedExpenseIds", () => {
  it("lists a variable expense with no amount entered", () => {
    expect(findEstimatedExpenseIds({}, [makeExpense("power")])).toEqual([
      "power",
    ]);
  });

  it("lists a variable expense whose amount is explicitly undefined", () => {
    expect(
      findEstimatedExpenseIds({ power: undefined }, [makeExpense("power")]),
    ).toEqual(["power"]);
  });

  it("leaves out a variable expense with an amount entered", () => {
    expect(
      findEstimatedExpenseIds({ power: 85 }, [makeExpense("power")]),
    ).toEqual([]);
  });

  it("leaves out a variable expense entered as zero", () => {
    expect(
      findEstimatedExpenseIds({ power: 0 }, [makeExpense("power")]),
    ).toEqual([]);
  });

  it("leaves out a fixed expense", () => {
    expect(
      findEstimatedExpenseIds({}, [makeExpense("rent", { isFixed: true })]),
    ).toEqual([]);
  });

  it("leaves out an expense that isn't set aside", () => {
    expect(
      findEstimatedExpenseIds({}, [
        makeExpense("gym", { type: ReconciliationExpenseType.NotSetAside }),
      ]),
    ).toEqual([]);
  });

  it("lists only the unentered ones, in expense order", () => {
    expect(
      findEstimatedExpenseIds({ water: 30 }, [
        makeExpense("power"),
        makeExpense("water"),
        makeExpense("gas", { type: ReconciliationExpenseType.RunningBalance }),
      ]),
    ).toEqual(["power", "gas"]);
  });
});
