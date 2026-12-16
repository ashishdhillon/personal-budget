import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useReconciliationEntries } from "@/hooks/use-reconciliation-entries";
import { makeReconciliation } from "@/lib/reconciliation/fixtures";

const saved = makeReconciliation({
  accountBalances: { checking: 5000 },
  expenseAmounts: { rent: 1800 },
});

function renderEntries(month: string, isFetching = false) {
  return renderHook(
    (props: { isFetching: boolean }) =>
      useReconciliationEntries({
        month,
        savedQuery: { data: saved, isFetching: props.isFetching },
        uid: "uid-1",
      }),
    { initialProps: { isFetching } },
  );
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-05-15T12:00:00") });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("useReconciliationEntries", () => {
  it("starts from the saved values", () => {
    const { result } = renderEntries("2026-05");
    expect(result.current.entries.accountBalances).toEqual({ checking: 5000 });
  });

  it("waits for a refetch before loading the saved values", () => {
    const { result } = renderEntries("2026-05", true);
    expect(result.current.isLoaded).toBe(false);
  });

  it("loads the saved values once the refetch ends", () => {
    const { rerender, result } = renderEntries("2026-05", true);
    rerender({ isFetching: false });
    expect(result.current.entries.accountBalances).toEqual({ checking: 5000 });
  });

  it("drops edits when the month is loaded again", () => {
    const { result } = renderEntries("2026-05");
    act(() => {
      result.current.setAmounts("accountBalances", { checking: 1 });
    });
    act(() => {
      result.current.reload();
    });
    expect(result.current.entries.accountBalances).toEqual({ checking: 5000 });
  });

  it.each([
    ["keeps a past month's", "2026-04", { rent: 1800 }],
    ["doesn't keep the current month's", "2026-05", undefined],
    ["doesn't keep a later month's", "2026-06", undefined],
  ])("%s saved expense amounts", (_name, month, kept) => {
    const { result } = renderEntries(month);
    expect(result.current.entries.keptExpenseAmounts).toEqual(kept);
  });
});

describe("useReconciliationEntries — a newer saved copy", () => {
  const newer = makeReconciliation({
    accountBalances: { checking: 6200, savings: 900 },
    expenseAmounts: { rent: 1850 },
    savedAt: new Date(saved.savedAt.getTime() + 60_000),
  });

  /** Edits Checking, then finds the newer copy. */
  function editThenRefresh() {
    const hook = renderHook(
      (data: typeof saved) =>
        useReconciliationEntries({
          month: "2026-05",
          savedQuery: { data, isFetching: false },
          uid: "uid-1",
        }),
      { initialProps: saved },
    );
    act(() => {
      hook.result.current.setAmounts("accountBalances", { checking: 5500 });
    });
    hook.rerender(newer);
    return hook.result;
  }

  it("takes it, except for the edit, when keeping edits", () => {
    const result = editThenRefresh();
    act(() => {
      result.current.keepEdits();
    });
    expect(result.current.entries).toMatchObject({
      accountBalances: { checking: 5500, savings: 900 },
      expenseAmounts: { rent: 1850 },
    });
  });

  it("starts from it after keeping edits", () => {
    const result = editThenRefresh();
    act(() => {
      result.current.keepEdits();
    });
    expect(result.current.startedFrom).toEqual(newer);
  });

  it("counts every value as an edit after an unconfirmed save", () => {
    const result = editThenRefresh();
    act(() => {
      result.current.markSaveUnconfirmed({ fixedExpenseIds: [] });
    });
    expect(result.current.keptEntries.expenseAmounts).toEqual({ rent: 1800 });
  });

  it("no longer does once the saved copy is loaded", () => {
    const result = editThenRefresh();
    act(() => {
      result.current.markSaveUnconfirmed({ fixedExpenseIds: [] });
    });
    act(() => {
      result.current.loadSaved();
    });
    expect(result.current.saveUnconfirmed).toBe(false);
  });
});

describe("useReconciliationEntries — setting amounts", () => {
  it("leaves one that changed meanwhile", () => {
    const { result } = renderEntries("2026-05");
    act(() => {
      result.current.setAmounts("expenseAmounts", { rent: 1750 });
      result.current.setAmounts(
        "expenseAmounts",
        { gym: 45, rent: 1900 },
        { rent: 1800 },
      );
    });
    expect(result.current.entries.expenseAmounts).toEqual({
      gym: 45,
      rent: 1750,
    });
  });
});
