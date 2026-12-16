"use client";

import { Pencil, Trash2 } from "lucide-react";

import { GOAL_PURCHASE_ROW_COPY as COPY } from "@/components/goal-purchase/copy";
import { Button } from "@/components/ui/button";
import { formatCalendarDay } from "@/lib/calendar-day";
import type { SavingsGoalPurchase } from "@/lib/firebase/schema/savings-goals";
import { currencyFormatter } from "@/lib/formatters";

/** What a purchase's ledger expense says about it. */
export interface PurchaseEntry {
  description: string;
  notes?: string;
}

export interface GoalPurchaseRowProps {
  purchase: SavingsGoalPurchase;
  /** The linked expense's summary and notes, when it was found. */
  entry: PurchaseEntry | undefined;
  /** Edits the purchase; offered only for a purchase with a ledger expense. */
  onEdit?: (purchase: SavingsGoalPurchase, entry: PurchaseEntry) => void;
  /** Deletes the purchase; offered only for a purchase with a ledger expense. */
  onDelete?: (purchase: SavingsGoalPurchase, entry: PurchaseEntry) => void;
}

/** One purchase made towards a goal, with its edit and delete actions. */
export function GoalPurchaseRow({
  purchase,
  entry,
  onEdit,
  onDelete,
}: GoalPurchaseRowProps) {
  const label = entry?.description ?? formatCalendarDay(purchase.date);

  return (
    <li className="flex items-start justify-between gap-4 border-t px-4 py-2 text-sm">
      <div className="flex min-w-0 flex-col gap-0.5">
        {entry !== undefined && (
          <span className="truncate font-medium">{entry.description}</span>
        )}
        <span className="text-xs text-muted-foreground">
          {purchase.transactionId === undefined
            ? COPY.unlinkedPurchase(formatCalendarDay(purchase.date))
            : formatCalendarDay(purchase.date)}
        </span>
        {entry?.notes !== undefined && (
          <p className="whitespace-pre-line text-xs text-muted-foreground">
            {entry.notes}
          </p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <span className="font-mono tabular-nums">
          {currencyFormatter.format(purchase.amount)}
        </span>
        {/* Only a purchase whose ledger expense is known can change: the
            change goes through that expense, so goal and ledger stay in step. */}
        {entry !== undefined && onEdit !== undefined && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={COPY.editButtonLabel(label)}
            onClick={() => {
              onEdit(purchase, entry);
            }}
          >
            <Pencil aria-hidden="true" className="size-4" />
          </Button>
        )}
        {entry !== undefined && onDelete !== undefined && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={COPY.deleteButtonLabel(label)}
            onClick={() => {
              onDelete(purchase, entry);
            }}
          >
            <Trash2 aria-hidden="true" className="size-4 text-destructive" />
          </Button>
        )}
      </div>
    </li>
  );
}
