import {
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  useCreditCards,
  useDeleteCreditCard,
  useSaveCreditCard,
} from "@/hooks/use-credit-cards";
import type { ReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";
import { getCreditCards, updateCreditCard } from "@/services/credit-cards";

vi.mock("@/services/credit-cards", () => ({
  createCreditCard: vi.fn(),
  deleteCreditCard: vi.fn(),
  getCreditCards: vi.fn(),
  updateCreditCard: vi.fn(),
}));

const rewards = { id: "rewards", name: "Rewards Card" };
const travel = { id: "travel", name: "Travel Card" };
const gymOnAmex: ReconciliationExpense = {
  cardId: "travel",
  id: "gym",
  name: "Gym",
  type: ReconciliationExpenseType.NotSetAside,
  typicalAmount: 40,
};

beforeEach(() => {
  vi.mocked(getCreditCards).mockResolvedValue([rewards]);
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  onlineManager.setOnline(true);
});

function renderCards(expenses?: ReconciliationExpense[]) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client }, children);
  const { rerender, result } = renderHook(
    ({ expenses: current }) => ({
      cards: useCreditCards("uid-1", current),
      remove: useDeleteCreditCard("uid-1"),
      save: useSaveCreditCard("uid-1"),
    }),
    { initialProps: { expenses }, wrapper },
  );
  return { client, rerender, result };
}

describe("useCreditCards", () => {
  it("has no loaded cards while the first load waits for the network", () => {
    onlineManager.setOnline(false);
    const { result } = renderCards();
    expect(result.current.cards).toMatchObject({
      isLoading: true,
      loadedCards: undefined,
    });
  });

  it("counts a refetch waiting for the network as fetching", async () => {
    const { client, result } = renderCards();
    await waitFor(() => {
      expect(result.current.cards.loadedCards).toEqual([rewards]);
    });
    onlineManager.setOnline(false);
    act(() => {
      void client.invalidateQueries();
    });
    await waitFor(() => {
      expect(result.current.cards.isFetching).toBe(true);
    });
  });

  it("reports an error when the first load fails", async () => {
    const error = new Error("offline");
    vi.mocked(getCreditCards).mockRejectedValue(error);
    const { result } = renderCards();
    await waitFor(() => {
      expect(result.current.cards.error).toBe(error);
    });
  });

  it("keeps the cards without an error when a later refetch fails", async () => {
    const { client, result } = renderCards();
    await waitFor(() => {
      expect(result.current.cards.loadedCards).toEqual([rewards]);
    });
    vi.mocked(getCreditCards).mockRejectedValue(new Error("offline"));
    await act(() => client.refetchQueries());
    expect(result.current.cards).toMatchObject({
      error: undefined,
      loadedCards: [rewards],
    });
  });

  it("doesn't report a failed refresh once the cards load", async () => {
    const { result } = renderCards();
    await waitFor(() => {
      expect(result.current.cards.loadedCards).toEqual([rewards]);
    });
    expect(result.current.cards.refreshFailed).toBe(false);
  });

  it("reports a failed refresh after a refetch fails", async () => {
    const { client, result } = renderCards();
    await waitFor(() => {
      expect(result.current.cards.loadedCards).toEqual([rewards]);
    });
    vi.mocked(getCreditCards).mockRejectedValue(new Error("offline"));
    await act(() => client.refetchQueries());
    await waitFor(() => {
      expect(result.current.cards.refreshFailed).toBe(true);
    });
  });

  it.each([
    ["saving", "save", { input: { name: "Store card" } }],
    ["deleting", "remove", "rewards"],
  ] as const)("refetches the cards after %s one", async (_name, key, args) => {
    const { result } = renderCards();
    await waitFor(() => {
      expect(result.current.cards.isLoading).toBe(false);
    });
    vi.mocked(getCreditCards).mockResolvedValue([]);
    await act(() => result.current[key].mutateAsync(args as never));
    await waitFor(() => {
      expect(result.current.cards.loadedCards).toEqual([]);
    });
  });

  it("removes a deleted card even when the refetch fails", async () => {
    const { result } = renderCards();
    await waitFor(() => {
      expect(result.current.cards.loadedCards).toEqual([rewards]);
    });
    vi.mocked(getCreditCards).mockRejectedValue(new Error("offline"));
    await act(() => result.current.remove.mutateAsync("rewards"));
    await waitFor(() => {
      expect(result.current.cards.loadedCards).toEqual([]);
    });
  });

  it("refetches the cards when a save fails", async () => {
    const { result } = renderCards();
    await waitFor(() => {
      expect(result.current.cards.loadedCards).toEqual([rewards]);
    });
    vi.mocked(updateCreditCard).mockRejectedValue(new Error("not found"));
    vi.mocked(getCreditCards).mockResolvedValue([]);
    act(() => {
      result.current.save.mutate({ id: "rewards", input: { name: "Travel" } });
    });
    await waitFor(() => {
      expect(result.current.cards.loadedCards).toEqual([]);
    });
  });
});

describe("useCreditCards with an expense charged to an unknown card", () => {
  it("finds a card added elsewhere since the cards loaded", async () => {
    vi.mocked(getCreditCards)
      .mockResolvedValueOnce([rewards])
      .mockResolvedValue([rewards, travel]);
    const { result } = renderCards([gymOnAmex]);
    await waitFor(() => {
      expect(result.current.cards.loadedCards).toEqual([rewards, travel]);
    });
  });

  it("counts the cards as loading until they are fetched again", async () => {
    vi.mocked(getCreditCards)
      .mockResolvedValueOnce([rewards])
      .mockReturnValue(new Promise(() => undefined));
    const { result } = renderCards([gymOnAmex]);
    await waitFor(() => {
      expect(result.current.cards.creditCards).toEqual([rewards]);
    });
    expect(result.current.cards).toMatchObject({
      isLoading: true,
      loadedCards: undefined,
    });
  });

  it("returns the cards once a fresh list still lacks it", async () => {
    const { result } = renderCards([gymOnAmex]);
    await waitFor(() => {
      expect(result.current.cards.loadedCards).toEqual([rewards]);
    });
    expect(getCreditCards).toHaveBeenCalledTimes(2);
  });

  it("reports an error when the cards can't be fetched again", async () => {
    const error = new Error("offline");
    vi.mocked(getCreditCards)
      .mockResolvedValueOnce([rewards])
      .mockRejectedValue(error);
    const { result } = renderCards([gymOnAmex]);
    await waitFor(() => {
      expect(result.current.cards.error).toBe(error);
    });
  });

  it("ignores an earlier failed refetch while it checks", async () => {
    vi.mocked(getCreditCards)
      .mockResolvedValueOnce([rewards])
      .mockRejectedValueOnce(new Error("offline"))
      .mockReturnValue(new Promise(() => undefined));
    const { client, rerender, result } = renderCards([]);
    await waitFor(() => {
      expect(result.current.cards.loadedCards).toEqual([rewards]);
    });
    await act(() => client.refetchQueries());
    rerender({ expenses: [gymOnAmex] });
    expect(result.current.cards).toMatchObject({
      error: undefined,
      isLoading: true,
    });
  });
});
