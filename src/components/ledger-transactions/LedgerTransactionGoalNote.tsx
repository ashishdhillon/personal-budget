"use client";

import { ArrowLeftRight, Target } from "lucide-react";
import Link from "next/link";

import { LEDGER_TRANSACTION_LIST_COPY } from "@/components/ledger-transactions/copy";

export interface LedgerTransactionGoalLink {
  goalId: string;
  /** Absent when the goal isn't among the ledger's goals. */
  goalName?: string;
  isGoalDeleted: boolean;
}

interface LedgerTransactionGoalNoteProps {
  /** Half of a moved goal's funding transfer (`isGoalTransfer`). */
  isGoalTransfer?: boolean;
  goalLink?: LedgerTransactionGoalLink;
}

/** The goal a ledger row belongs to, under its description. */
export function LedgerTransactionGoalNote({
  isGoalTransfer = false,
  goalLink,
}: LedgerTransactionGoalNoteProps) {
  return (
    <>
      {isGoalTransfer && (
        <span className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
          <ArrowLeftRight aria-hidden="true" className="size-3 shrink-0" />
          {LEDGER_TRANSACTION_LIST_COPY.goalTransferLabel}
        </span>
      )}
      {goalLink !== undefined &&
        (goalLink.goalName !== undefined ? (
          <Link
            href={`/goals/${goalLink.goalId}/purchase`}
            className="mt-0.5 flex w-fit items-center gap-1 text-xs text-muted-foreground underline-offset-4 hover:underline"
          >
            <Target aria-hidden="true" className="size-3 shrink-0" />
            {LEDGER_TRANSACTION_LIST_COPY.goalLinkLabel(goalLink.goalName)}
          </Link>
        ) : (
          <span className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
            <Target aria-hidden="true" className="size-3 shrink-0" />
            {goalLink.isGoalDeleted
              ? LEDGER_TRANSACTION_LIST_COPY.deletedGoalLabel
              : LEDGER_TRANSACTION_LIST_COPY.goalPurchaseLabel}
          </span>
        ))}
    </>
  );
}
