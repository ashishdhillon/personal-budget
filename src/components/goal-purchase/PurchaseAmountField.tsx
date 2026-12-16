"use client";

import { GOAL_PURCHASE_FORM_COPY } from "@/components/goal-purchase/copy";
import { GoalPurchaseWarning } from "@/components/goal-purchase/GoalPurchaseWarning";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface PurchaseAmountFieldProps {
  /** The ledger's cash, never below zero; a larger amount gets a warning. */
  availableCash: number;
  error?: string;
  onChange: (value: string) => void;
  value: string;
}

/** The purchase amount, with its validation error or cash warning below it. */
export function PurchaseAmountField({
  availableCash,
  error,
  onChange,
  value,
}: PurchaseAmountFieldProps) {
  const exceedsCash = error === undefined && parseFloat(value) > availableCash;
  const describedBy =
    error !== undefined
      ? "purchase-amount-error"
      : exceedsCash
        ? "purchase-amount-warning"
        : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="purchase-amount">
        {GOAL_PURCHASE_FORM_COPY.amountLabel}
      </Label>
      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-sm text-muted-foreground">
          {GOAL_PURCHASE_FORM_COPY.amountPrefix}
        </span>
        <Input
          id="purchase-amount"
          type="number"
          min="0.01"
          step={0.01}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
          }}
          className="pl-6"
          aria-invalid={error !== undefined}
          aria-describedby={describedBy}
        />
      </div>
      {error !== undefined && (
        <p
          id="purchase-amount-error"
          role="alert"
          className="text-xs text-destructive"
        >
          {error}
        </p>
      )}
      {exceedsCash && (
        <GoalPurchaseWarning
          id="purchase-amount-warning"
          ledgerCashBalance={availableCash}
        />
      )}
    </div>
  );
}
