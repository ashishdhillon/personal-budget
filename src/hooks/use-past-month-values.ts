"use client";

import { useMemo } from "react";

import { useStoredReconciliation } from "@/hooks/use-stored-reconciliation";
import { pastMonthValues } from "@/lib/reconciliation/past-month-values";
import { shiftReconciliationMonth } from "@/lib/reconciliation/reconciliation-month";

/**
 * The month before `month`, as the hints /reconcile shows beside its inputs
 * (see `pastMonthValues`), and whether it is still loading. A failed read
 * leaves no hints.
 */
export function usePastMonthValues(uid: string, month: string) {
  const { data, isLoading } = useStoredReconciliation(
    uid,
    shiftReconciliationMonth(month, -1),
  );
  const values = useMemo(() => pastMonthValues(data), [data]);
  return { isLoading, values };
}
