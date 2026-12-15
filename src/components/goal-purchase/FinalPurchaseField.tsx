"use client";

import { Label } from "@/components/ui/label";

import { GOAL_PURCHASE_FORM_COPY } from "./copy";

export interface FinalPurchaseFieldProps {
  /** Whether the purchase is the final one, which closes the goal. */
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

/** The "final purchase" box, with a hint on what recording will do. */
export function FinalPurchaseField({
  checked,
  onCheckedChange,
}: FinalPurchaseFieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <input
          id="purchase-final"
          type="checkbox"
          checked={checked}
          aria-describedby="purchase-final-hint"
          className="size-4 accent-primary"
          onChange={(e) => {
            onCheckedChange(e.target.checked);
          }}
        />
        <Label htmlFor="purchase-final">
          {GOAL_PURCHASE_FORM_COPY.finalPurchaseLabel}
        </Label>
      </div>
      <p id="purchase-final-hint" className="text-xs text-muted-foreground">
        {checked
          ? GOAL_PURCHASE_FORM_COPY.finalPurchaseHint
          : GOAL_PURCHASE_FORM_COPY.partialPurchaseHint}
      </p>
    </div>
  );
}
