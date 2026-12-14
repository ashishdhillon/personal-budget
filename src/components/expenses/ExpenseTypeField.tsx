"use client";

import { useId } from "react";

import { Button } from "@/components/ui/button";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";

import { EXPENSE_TYPE_COPY } from "./ExpenseType.copy";

const TYPE_ORDER = [
  ReconciliationExpenseType.StatementBalance,
  ReconciliationExpenseType.RunningBalance,
  ReconciliationExpenseType.NotSetAside,
] as const;

export interface ExpenseTypeFieldProps {
  onTypeChange: (value: ReconciliationExpenseType) => void;
  type: ReconciliationExpenseType;
}

export function ExpenseTypeField({
  onTypeChange,
  type,
}: ExpenseTypeFieldProps) {
  const baseId = useId();
  const labelId = `${baseId}-label`;

  return (
    <div className="flex flex-col gap-1.5">
      <p id={labelId} className="text-sm font-medium leading-none">
        {EXPENSE_TYPE_COPY.fieldLabel}
      </p>
      <div
        role="group"
        aria-labelledby={labelId}
        className="flex flex-col gap-3"
      >
        {TYPE_ORDER.map((option) => (
          <div key={option} className="flex flex-col items-start gap-1">
            <Button
              type="button"
              variant={type === option ? "default" : "outline"}
              size="sm"
              aria-pressed={type === option}
              aria-describedby={`${baseId}-${option}-hint`}
              onClick={() => {
                onTypeChange(option);
              }}
            >
              {EXPENSE_TYPE_COPY.labels[option]}
            </Button>
            <p
              id={`${baseId}-${option}-hint`}
              className="text-xs text-muted-foreground"
            >
              {EXPENSE_TYPE_COPY.hints[option]}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
