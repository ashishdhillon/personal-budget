"use client";

import { useMemo, useState } from "react";

import type {
  CardBalances,
  Reconciliation,
} from "@/lib/firebase/schema/reconciliations";
import {
  type EnteredValues,
  keepEdits,
  savedValues,
  toEntryValues,
  type UnconfirmedSave,
} from "@/lib/reconciliation/keep-edits";
import { currentReconciliationMonth } from "@/lib/reconciliation/reconciliation-month";

export interface ReconciliationEntriesOptions {
  month: string;
  /** The month's saved reconciliation, `null` if it was never saved. */
  savedQuery: { data: Reconciliation | null | undefined; isFetching: boolean };
  uid: string;
}

/**
 * The values entered for a month on /reconcile, starting from its saved ones.
 */
export function useReconciliationEntries({
  month,
  savedQuery,
  uid,
}: ReconciliationEntriesOptions) {
  const [entered, setEntered] = useState<EnteredValues>(() =>
    savedValues(undefined),
  );
  // The `uid:month` whose saved entries have been loaded into the inputs.
  const [loadedKey, setLoadedKey] = useState<string>();
  // The saved copy the inputs were last loaded from or saved as.
  const [startedFrom, setStartedFrom] = useState<Reconciliation>();
  const [unconfirmedSave, setUnconfirmedSave] = useState<UnconfirmedSave>();
  const saved = savedQuery.data ?? undefined;

  /** Keeps every value as it is, as entered over the latest saved copy. */
  const continueFromSaved = () => {
    setStartedFrom(saved);
    setUnconfirmedSave(undefined);
  };

  /** Shows the saved values, dropping any edits. */
  const loadSaved = () => {
    continueFromSaved();
    setEntered(savedValues(saved));
  };

  // Load a month's saved entries (blank if never saved) once each time the
  // month is opened, from fresh data only: a cached copy may be out of date,
  // so wait out its refetch. Edits then take over. The inputs are hidden until
  // then, so nothing typed can be overwritten.
  const monthKey = `${uid}:${month}`;
  const isLoaded = loadedKey === monthKey;
  if (savedQuery.data !== undefined && !savedQuery.isFetching && !isLoaded) {
    setLoadedKey(monthKey);
    loadSaved();
  }

  // Saving a past month again keeps its fixed expenses as they were: a change
  // to an expense applies from now on.
  const isPastMonth = month < currentReconciliationMonth();
  const keptExpenseAmounts = isPastMonth ? saved?.expenseAmounts : undefined;

  const entries = useMemo(
    () => ({ ...toEntryValues(entered), keptExpenseAmounts }),
    [entered, keptExpenseAmounts],
  );
  const kept = keepEdits({ entered, saved, startedFrom, unconfirmedSave });

  return {
    /** Undefined while blank; `entries` counts that as zero. */
    alreadyInvested: entered.alreadyInvested.amount,
    continueFromSaved,
    entries,
    isLoaded,
    /** Takes the newer saved values, except where an entry was edited. */
    keepEdits: () => {
      continueFromSaved();
      setEntered(kept);
    },
    /** What `keepEdits` would give. */
    keptEntries: toEntryValues(kept),
    loadSaved,
    /** Notes a save that failed but may still have been stored. */
    markSaveUnconfirmed: setUnconfirmedSave,
    /** Loads the month again, dropping any edits. */
    reload: () => {
      setLoadedKey(undefined);
    },
    saveUnconfirmed: unconfirmedSave !== undefined,
    setAlreadyInvested: (amount: number | undefined) => {
      setEntered((prev) => ({ ...prev, alreadyInvested: { amount } }));
    },
    /** With `unlessChangedFrom`, leaves any amount that isn't the one in it. */
    setAmounts: (
      group: "accountBalances" | "expenseAmounts" | "holdingBalances",
      amounts: Record<string, number | undefined>,
      unlessChangedFrom?: Record<string, number | undefined>,
    ) => {
      setEntered((prev) => ({
        ...prev,
        [group]: {
          ...prev[group],
          ...Object.fromEntries(
            Object.entries(amounts).filter(
              ([id]) =>
                unlessChangedFrom === undefined ||
                prev[group][id] === unlessChangedFrom[id],
            ),
          ),
        },
      }));
    },
    setCardBalances: (cardId: string, balances: CardBalances) => {
      setEntered((prev) => ({
        ...prev,
        cardBalances: { ...prev.cardBalances, [cardId]: balances },
      }));
    },
    /** The saved copy these values started from, if there was one. */
    startedFrom,
  };
}
