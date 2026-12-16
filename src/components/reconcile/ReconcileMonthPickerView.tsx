"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useId, useState } from "react";

import { ReconcileDiscardChangesDialogView } from "@/components/reconcile/ReconcileDiscardChangesDialogView";
import { RECONCILE_MONTH_PICKER_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileMonthPickerView.copy";
import { Button } from "@/components/ui/button";
import { shiftReconciliationMonth } from "@/lib/reconciliation/reconciliation-month";

export interface ReconcileMonthPickerViewProps {
  disabled?: boolean;
  /** Changing month would lose entered values, so it asks first. */
  hasUnsavedChanges?: boolean;
  /** `YYYY-MM` */
  month: string;
  onMonthChange: (month: string) => void;
}

export function ReconcileMonthPickerView({
  disabled = false,
  hasUnsavedChanges = false,
  month,
  onMonthChange,
}: ReconcileMonthPickerViewProps) {
  const labelId = useId();
  // The month asked for, while the user decides whether to lose their changes.
  const [pendingMonth, setPendingMonth] = useState<string>();

  const step = (months: number) => {
    const nextMonth = shiftReconciliationMonth(month, months);
    if (hasUnsavedChanges) setPendingMonth(nextMonth);
    else onMonthChange(nextMonth);
  };

  return (
    <div className="space-y-1">
      <p id={labelId} className="text-sm font-medium">
        {COPY.monthLabel}
      </p>
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={COPY.previousMonth}
          disabled={disabled}
          onClick={() => {
            step(-1);
          }}
        >
          <ChevronLeft />
        </Button>
        <output
          aria-labelledby={labelId}
          className="w-20 text-center text-sm tabular-nums"
        >
          {month}
        </output>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={COPY.nextMonth}
          disabled={disabled}
          onClick={() => {
            step(1);
          }}
        >
          <ChevronRight />
        </Button>
      </div>
      <ReconcileDiscardChangesDialogView
        month={month}
        onDiscard={() => {
          setPendingMonth(undefined);
          if (pendingMonth !== undefined) onMonthChange(pendingMonth);
        }}
        onStay={() => {
          setPendingMonth(undefined);
        }}
        open={pendingMonth !== undefined}
      />
    </div>
  );
}
