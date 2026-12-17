"use client";

import { useId, useState } from "react";

import { CURRENCY_INPUT_COPY } from "@/components/currency-input/CurrencyInput.copy";
import { parseAmountText } from "@/components/currency-input/parse-amount-text";
import { Input, type InputProps } from "@/components/ui/input";
import { currencyAmountFormatter } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export interface CurrencyInputProps extends Omit<
  InputProps,
  | "defaultValue"
  | "inputMode"
  | "max"
  | "min"
  | "onChange"
  | "placeholder"
  | "step"
  | "type"
  | "value"
> {
  /** The amount shown, or `undefined` for an empty input. */
  amount: number | undefined;
  /** Refuse a minus sign, and stop the down arrow at zero. */
  nonNegative?: boolean;
  /** Called with each new amount as it is typed, `undefined` when cleared. */
  onAmountChange: (amount: number | undefined) => void;
  /** An amount to show greyed out until one is typed, such as an estimate. */
  placeholderAmount?: number;
}

function formatAmount(amount: number | undefined): string {
  return amount === undefined ? "" : currencyAmountFormatter.format(amount);
}

// The arrow keys step an amount by a cent, as a numeric input's `step="0.01"`
// did before the input became text so it could show thousands separators.
const STEP_DIRECTIONS: Partial<Record<string, 1 | -1>> = {
  ArrowDown: -1,
  ArrowUp: 1,
};

function stepAmount(amount: number | undefined, direction: 1 | -1): number {
  // In whole cents, so repeated steps don't pick up float error.
  return Math.round((amount ?? 0) * 100 + direction) / 100;
}

/**
 * A dollar-amount input with a fixed `$` at its left edge, so a typed amount
 * reads as money just like a formatted one. Away from focus it shows the
 * amount with thousands separators ("1,250.75"); while focused it shows the
 * plain number, so typing and the caret behave normally. Typed or pasted
 * commas are accepted, and the arrow keys step the amount by a cent. The `$`
 * is decoration only, never part of the value.
 * Screen readers hear the currency through a hidden description instead.
 */
export function CurrencyInput({
  amount,
  "aria-describedby": ariaDescribedBy,
  className,
  nonNegative = false,
  onAmountChange,
  onBlur,
  onFocus,
  onKeyDown,
  placeholderAmount,
  ...props
}: CurrencyInputProps) {
  const currencyId = useId();
  // The text being edited, while the input has focus; undefined otherwise.
  const [draft, setDraft] = useState<string>();

  return (
    <div className="relative">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-sm text-muted-foreground"
      >
        {CURRENCY_INPUT_COPY.prefix}
      </span>
      <span id={currencyId} className="sr-only">
        {CURRENCY_INPUT_COPY.currencyDescription}
      </span>
      <Input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        // `pl-6` comes last so a caller's padding can't slide text under the `$`.
        className={cn(className, "pl-6")}
        aria-describedby={
          ariaDescribedBy === undefined
            ? currencyId
            : `${currencyId} ${ariaDescribedBy}`
        }
        placeholder={formatAmount(placeholderAmount) || undefined}
        value={draft ?? formatAmount(amount)}
        onFocus={(e) => {
          setDraft(amount === undefined ? "" : amount.toString());
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setDraft(undefined);
          onBlur?.(e);
        }}
        onChange={(e) => {
          const text = e.target.value;
          const parsed = parseAmountText(text, { nonNegative });
          if (parsed.kind === "invalid") return;
          setDraft(text);
          const next = parsed.kind === "amount" ? parsed.amount : undefined;
          if (next !== amount) onAmountChange(next);
        }}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          const direction = STEP_DIRECTIONS[e.key];
          if (direction === undefined || e.defaultPrevented) return;
          e.preventDefault();
          const stepped = stepAmount(amount, direction);
          const next = nonNegative ? Math.max(0, stepped) : stepped;
          setDraft(next.toString());
          if (next !== amount) onAmountChange(next);
        }}
        {...props}
      />
    </div>
  );
}
