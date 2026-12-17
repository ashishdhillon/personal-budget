"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useId } from "react";

import { RECONCILE_MONTH_PICKER_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileMonthPickerView.copy";
import { Button } from "@/components/ui/button";
import { shiftReconciliationMonth } from "@/lib/reconciliation/reconciliation-month";

export interface ReconcileMonthPickerViewProps {
  disabled?: boolean;
  /** `YYYY-MM`: the furthest month ahead the picker can reach. */
  latestMonth: string;
  /** `YYYY-MM` */
  month: string;
  onMonthChange: (month: string) => void;
}

export function ReconcileMonthPickerView({
  disabled = false,
  latestMonth,
  month,
  onMonthChange,
}: ReconcileMonthPickerViewProps) {
  const labelId = useId();
  // `YYYY-MM` months sort as strings.
  const isAtLatest = month >= latestMonth;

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
            onMonthChange(shiftReconciliationMonth(month, -1));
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
          disabled={disabled || isAtLatest}
          onClick={() => {
            onMonthChange(shiftReconciliationMonth(month, 1));
          }}
        >
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}
