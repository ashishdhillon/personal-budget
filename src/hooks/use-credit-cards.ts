"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { CreditCardInput } from "@/lib/credit-cards/schema";
import type { CreditCard } from "@/lib/firebase/schema/credit-cards";
import type { ReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";
import {
  createCreditCard,
  deleteCreditCard,
  getCreditCards,
  updateCreditCard,
} from "@/services/credit-cards";

const NO_CARDS: CreditCard[] = [];
const NO_EXPENSES: ReconciliationExpense[] = [];

export function creditCardsQueryKey(uid: string) {
  return ["credit-cards", uid];
}

/** The ids of cards the expenses are charged to that `cards` doesn't have. */
function unknownCardIds(
  expenses: ReconciliationExpense[],
  cards: CreditCard[],
): string[] {
  const known = new Set(cards.map(({ id }) => id));
  const charged = expenses.flatMap(({ cardId }) => cardId ?? []);
  return [...new Set(charged)].filter((id) => !known.has(id)).sort();
}

/**
 * The user's credit cards. Expenses update live but cards don't, so an expense
 * can name a card added elsewhere since the cards loaded. Pass the `expenses` to
 * fetch the cards again when one does: until that settles the cards count as
 * loading, and after it a card still missing really was deleted.
 */
export function useCreditCards(
  uid: string,
  expenses: ReconciliationExpense[] = NO_EXPENSES,
) {
  const queryClient = useQueryClient();
  const queryKey = creditCardsQueryKey(uid);
  const { data, error, fetchStatus, isPending, isRefetchError } = useQuery({
    queryKey,
    queryFn: () => getCreditCards(),
    enabled: uid.length > 0,
  });
  const unknownIds = data === undefined ? [] : unknownCardIds(expenses, data);
  const isChecking = unknownIds.length > 0;
  const check = useQuery({
    queryKey: [...queryKey, "check", unknownIds],
    // Fetches the main list, so a later add, rename or delete replaces it.
    queryFn: () =>
      queryClient.query({ queryKey, queryFn: () => getCreditCards() }),
    enabled: isChecking,
    staleTime: Infinity,
  });
  const loadedCards = isChecking && !check.isSuccess ? undefined : data;

  // Not react-query's own `isLoading`, which is false while a first load waits
  // for the network and would make "not loaded" look like "no cards". A failed
  // refetch isn't an `error`, because the cards loaded before it still show.
  return {
    creditCards: data ?? NO_CARDS,
    error:
      data === undefined
        ? (error ?? undefined)
        : isChecking
          ? (check.error ?? undefined)
          : undefined,
    isLoading: uid.length > 0 && (isPending || (isChecking && check.isPending)),
    /** A fetch is under way, or waiting for the network. */
    isFetching: fetchStatus !== "idle",
    /** Undefined until the cards load, to tell that apart from no cards. */
    loadedCards,
    /** The latest refetch failed, so the cards may be out of date. */
    refreshFailed: isRefetchError,
  };
}

/** Adds a card, or renames the one with `id`. Settles once the list is fresh. */
export function useSaveCreditCard(uid: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: CreditCardInput }) =>
      id === undefined ? createCreditCard(input) : updateCreditCard(id, input),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: creditCardsQueryKey(uid) }),
  });
}

/** Deletes a card and drops it from the list, then refreshes the list. */
export function useDeleteCreditCard(uid: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteCreditCard(id),
    onSuccess: (_result, id) => {
      // Drop it at once, in case the refetch fails.
      queryClient.setQueryData(
        creditCardsQueryKey(uid),
        (cards: CreditCard[] | undefined) =>
          cards?.filter((card) => card.id !== id),
      );
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: creditCardsQueryKey(uid),
      });
    },
  });
}
