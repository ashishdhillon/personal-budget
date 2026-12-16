"use client";

import { useId } from "react";

import { EXPENSE_FIXED_FIELD_COPY as COPY } from "@/components/expenses/ExpenseFixedField.copy";
import { Label } from "@/components/ui/label";

export interface ExpenseFixedFieldProps {
  isFixed: boolean;
  /** The expense is charged to a card, whose balances already include it. */
  isOnCard?: boolean;
  onIsFixedChange: (isFixed: boolean) => void;
}

/** Marks an expense as the same every month, so its amount isn't asked for. */
export function ExpenseFixedField({
  isFixed,
  isOnCard = false,
  onIsFixedChange,
}: ExpenseFixedFieldProps) {
  const inputId = useId();
  const hint = isFixed ? COPY.hintFixed : COPY.hintVaries;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <input
          id={inputId}
          type="checkbox"
          checked={isFixed}
          aria-describedby={`${inputId}-hint`}
          className="size-4 accent-primary"
          onChange={(e) => {
            onIsFixedChange(e.target.checked);
          }}
        />
        <Label htmlFor={inputId}>{COPY.label}</Label>
      </div>
      <p id={`${inputId}-hint`} className="text-xs text-muted-foreground">
        {isOnCard ? COPY.hintOnCard : hint}
      </p>
    </div>
  );
}
