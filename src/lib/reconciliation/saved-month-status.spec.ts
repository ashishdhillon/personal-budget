import { describe, expect, it } from "vitest";

import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";

import {
  makeReconciliation,
  makeReconciliationResult,
  makeSaveReconciliationInput,
} from "./fixtures";
import {
  savedMonthStatus,
  type SavedMonthStatusOptions,
} from "./saved-month-status";

const todaysResult = makeReconciliationResult({ recommendedInvestment: 875 });

/** A saved month with no entry edited, whose result would differ today. */
function makeOptions(
  overrides: Partial<SavedMonthStatusOptions> = {},
): SavedMonthStatusOptions {
  return {
    currentMonth: "2026-11",
    entries: makeSaveReconciliationInput(),
    expenses: [],
    figuresAreCurrent: true,
    month: "2026-11",
    result: todaysResult,
    saved: makeReconciliation(),
    ...overrides,
  };
}

const editedEntries = makeSaveReconciliationInput({
  accountBalances: { "account-a": 1 },
});

describe("savedMonthStatus", () => {
  it.each([
    ["canUpdate", "for the current month", {}],
    ["differs", "for a past month", { currentMonth: "2026-12" }],
    ["needsValues", "while values are missing", { result: undefined }],
    [undefined, "once an entry is edited", { entries: editedEntries }],
    [
      undefined,
      "when today's is the same",
      { result: makeReconciliationResult() },
    ],
  ])("gives %s as the difference %s", (difference, _name, overrides) => {
    expect(savedMonthStatus(makeOptions(overrides)).savedResultDifference).toBe(
      difference,
    );
  });

  it.each([
    ["offers", true],
    ["doesn't offer", false],
  ])("%s an update when figuresAreCurrent is %s", (_name, isCurrent) => {
    expect(
      savedMonthStatus(makeOptions({ figuresAreCurrent: isCurrent }))
        .canUpdateResult,
    ).toBe(isCurrent);
  });

  it.each([
    [true, "an edited entry", { entries: editedEntries }],
    [false, "no edit", {}],
    [true, "entries in a never-saved month", { saved: undefined }],
  ])("gives hasUnsavedChanges %s for %s", (expected, _name, overrides) => {
    expect(savedMonthStatus(makeOptions(overrides)).hasUnsavedChanges).toBe(
      expected,
    );
  });

  it.each([
    ["offers", true],
    ["doesn't offer", false],
  ])(
    "%s to store a first result when figuresAreCurrent is %s",
    (_name, isCurrent) => {
      expect(
        savedMonthStatus(
          makeOptions({
            figuresAreCurrent: isCurrent,
            saved: makeReconciliation({ result: undefined }),
          }),
        ).resultNowAvailable,
      ).toBe(isCurrent);
    },
  );

  it.each([
    [
      "the saved result while nothing is edited",
      {},
      makeReconciliationResult(),
    ],
    ["none once an entry is edited", { entries: editedEntries }, undefined],
  ])("gives %s", (_name, overrides, expected) => {
    expect(savedMonthStatus(makeOptions(overrides)).savedResult).toEqual(
      expected,
    );
  });
});

describe("savedMonthStatus — a fixed expense changed since the save", () => {
  const rentChanged: Partial<SavedMonthStatusOptions> = {
    expenses: [
      {
        id: "rent",
        isFixed: true,
        name: "Rent",
        type: ReconciliationExpenseType.StatementBalance,
        typicalAmount: 1900,
      },
    ],
    saved: makeReconciliation({
      expenseAmounts: { "expense-a": 240, rent: 1800 },
    }),
  };

  it.each([
    ["the saved amount while nothing is edited", {}, 1800],
    [
      "today's amount once an entry is edited",
      { entries: editedEntries },
      1900,
    ],
    [
      "a past month's saved amount, edited or not",
      { currentMonth: "2026-12", entries: editedEntries },
      1800,
    ],
  ])("shows %s", (_name, overrides, rent) => {
    expect(
      savedMonthStatus(makeOptions({ ...rentChanged, ...overrides }))
        .expenseAmounts,
    ).toMatchObject({ rent });
  });

  it("offers an update even if the result is the same", () => {
    expect(
      savedMonthStatus(
        makeOptions({ ...rentChanged, result: makeReconciliationResult() }),
      ).canUpdateResult,
    ).toBe(true);
  });
});

describe("savedMonthStatus — an older complete month after a card was added", () => {
  // The month was saved with every value. "card-b" was added since, so today's
  // setup needs its balance and gives no result until it is entered.
  const octoberResult = makeReconciliationResult({
    recommendedInvestment: 615,
  });
  const cardAdded: Partial<SavedMonthStatusOptions> = {
    currentMonth: "2026-12",
    month: "2026-10",
    result: undefined,
    saved: makeReconciliation({ month: "2026-10", result: octoberResult }),
  };

  it("warns that saving an edit removes the saved result", () => {
    expect(
      savedMonthStatus(makeOptions({ ...cardAdded, entries: editedEntries }))
        .removesResult,
    ).toBe(true);
  });

  it.each([
    ["nothing is edited", {}],
    [
      "the new card's balance is entered too",
      { entries: editedEntries, result: todaysResult },
    ],
    [
      "the month was saved without a result",
      {
        entries: editedEntries,
        saved: makeReconciliation({ month: "2026-10", result: undefined }),
      },
    ],
  ])("doesn't warn when %s", (_name, overrides) => {
    expect(
      savedMonthStatus(makeOptions({ ...cardAdded, ...overrides }))
        .removesResult,
    ).toBe(false);
  });

  it("keeps showing the saved result while nothing is edited", () => {
    expect(savedMonthStatus(makeOptions(cardAdded)).savedResult).toEqual(
      octoberResult,
    );
  });
});
