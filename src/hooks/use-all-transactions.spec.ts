import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

interface StoredValue {
  value?: unknown;
}

const stored = vi.hoisted((): StoredValue => ({}));

vi.mock("@/hooks/use-realtime-subscription", () => ({
  useRealtimeSubscription: (
    _path: string | undefined,
    select: (snapshot: {
      exists: () => boolean;
      val: () => unknown;
    }) => unknown,
  ) => ({
    data: select({
      exists: () => stored.value !== undefined,
      val: () => stored.value,
    }),
    isLoading: false,
    error: undefined,
  }),
}));

import { useAllTransactions } from "@/hooks/use-all-transactions";

const deposit = {
  type: "deposit",
  date: "2026-01-05",
  amount: 250,
  description: "Pay",
  createdAt: "2026-01-05T12:00:00.000Z",
  order: "V",
};

afterEach(() => {
  cleanup();
});

describe("useAllTransactions", () => {
  it("reads every ledger's transactions, each with its ledger", () => {
    stored.value = { travel: { a: deposit }, home: { b: deposit } };
    const { result } = renderHook(() => useAllTransactions("uid-1"));
    expect(
      result.current.transactions.map((tx) => [tx.ledgerId, tx.id]),
    ).toEqual([
      ["travel", "a"],
      ["home", "b"],
    ]);
  });

  it("skips a ledger entry that isn't a collection", () => {
    stored.value = { travel: { a: deposit }, broken: 7 };
    const { result } = renderHook(() => useAllTransactions("uid-1"));
    expect(result.current.transactions).toHaveLength(1);
  });

  it("gives no transactions when nothing is stored", () => {
    stored.value = undefined;
    const { result } = renderHook(() => useAllTransactions("uid-1"));
    expect(result.current.transactions).toEqual([]);
  });
});
