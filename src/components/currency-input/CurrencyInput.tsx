"use client";

import { useId } from "react";

import { CURRENCY_INPUT_COPY } from "@/components/currency-input/CurrencyInput.copy";
import { Input, type InputProps } from "@/components/ui/input";
import { currencyAmountFormatter } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export interface CurrencyInputProps extends Omit<
  InputProps,
  "placeholder" | "type"
> {
  /** An amount to show greyed out until one is typed, such as an estimate. */
  placeholderAmount?: number;
}

/**
 * A numeric dollar-amount input with a fixed `$` at its left edge, so a typed
 * amount reads as money just like a formatted one. The input stays
 * `type="number"`; the `$` is decoration only, never part of the value.
 * Screen readers hear the currency through a hidden description instead.
 */
export function CurrencyInput({
  "aria-describedby": ariaDescribedBy,
  className,
  placeholderAmount,
  ...props
}: CurrencyInputProps) {
  const currencyId = useId();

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
        type="number"
        // `pl-6` comes last so a caller's padding can't slide text under the `$`.
        className={cn(className, "pl-6")}
        aria-describedby={
          ariaDescribedBy === undefined
            ? currencyId
            : `${currencyId} ${ariaDescribedBy}`
        }
        placeholder={
          placeholderAmount === undefined
            ? undefined
            : currencyAmountFormatter.format(placeholderAmount)
        }
        {...props}
      />
    </div>
  );
}
