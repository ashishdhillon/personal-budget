import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { makeReconciliation } from "@/lib/reconciliation/fixtures";

import { useReconciliationEntries } from "./use-reconciliation-entries";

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
      result.current.setAccountBalances({ checking: 1 });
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
