"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";

import { CURRENCY_INPUT_COPY } from "@/components/currency-input/CurrencyInput.copy";
import {
  type AmountText,
  parseAmountText,
} from "@/components/currency-input/parse-amount-text";
import {
  plainSelection,
  type SelectionRange,
} from "@/components/currency-input/plain-selection";
import { selectionBeforeEdit } from "@/components/currency-input/selection-before-edit";
import { Input, type InputProps } from "@/components/ui/input";
import { currencyAmountFormatter } from "@/lib/formatters";
import { dollarsToWholeCents, toCents } from "@/lib/reconciliation/to-cents";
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

/**
 * Away from focus: thousands separators and always two decimal places, rounded
 * with `toCents` like the reconciliation figures, so a stored amount with more
 * decimals reads the same here as in the results.
 */
function formatAmount(amount: number | undefined): string {
  return amount === undefined
    ? ""
    : currencyAmountFormatter.format(toCents(amount) + 0);
}

/** While focused: the plain number, for editing. */
function plainAmount(amount: number | undefined): string {
  // In cents, so a stored amount with more decimals (from the API, or float
  // dust) is still editable rather than refused as a third decimal digit.
  return amount === undefined ? "" : toCents(amount).toString();
}

function amountOf(parsed: AmountText): number | undefined {
  return parsed.kind === "amount" ? parsed.amount : undefined;
}

// The arrow keys step an amount by a cent, as a numeric input's `step="0.01"`
// did before the input became text so it could show thousands separators.
const STEP_DIRECTIONS: Partial<Record<string, 1 | -1>> = {
  ArrowDown: -1,
  ArrowUp: 1,
};

function stepAmount(amount: number | undefined, direction: 1 | -1): number {
  // In whole cents, so repeated steps don't pick up float error.
  return (dollarsToWholeCents(amount ?? 0) + direction) / 100;
}

/**
 * A dollar-amount input with a fixed `$` at its left edge, so a typed amount
 * reads as money just like a formatted one. Away from focus it shows the
 * amount with thousands separators and cents ("1,250.00"); while focused it
 * shows the plain number, so typing and the caret behave normally. Typed or
 * pasted commas are accepted. A third decimal digit can't be typed, and a
 * pasted amount with more is rounded to cents, so the input always shows
 * exactly what is saved. The arrow keys step the amount by a cent. The `$` is
 * decoration only, never part of the value. Screen readers hear the currency
 * through a hidden description instead.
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
  onPaste,
  placeholderAmount,
  ...props
}: CurrencyInputProps) {
  const currencyId = useId();
  // The text being edited, while the input has focus; undefined otherwise.
  const [draft, setDraft] = useState<string>();
  const [shownAmount, setShownAmount] = useState(amount);
  // Swapping in the plain text on focus would drop the browser's selection,
  // so it is carried over once that text is on screen.
  const focusSelection = useRef<{
    input: HTMLInputElement;
    range: SelectionRange;
  }>(undefined);

  useLayoutEffect(() => {
    const pending = focusSelection.current;
    if (pending === undefined) return;
    focusSelection.current = undefined;
    pending.input.setSelectionRange(...pending.range);
  });

  // An amount that arrives from elsewhere while the input has focus, such as
  // one entered on another device, replaces the text being edited.
  if (!Object.is(amount, shownAmount)) {
    setShownAmount(amount);
    if (draft !== undefined && amountOf(parseAmountText(draft)) !== amount) {
      setDraft(plainAmount(amount));
    }
  }

  function enter(text: string, next: number | undefined) {
    setDraft(text);
    if (next !== amount) onAmountChange(next);
  }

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
        // iOS's decimal keypad has no minus key, so an amount that can be
        // negative gets the full keyboard instead.
        inputMode={nonNegative ? "decimal" : "text"}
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
          const input = e.currentTarget;
          const { selectionEnd, selectionStart, value } = input;
          const plain = plainAmount(amount);
          focusSelection.current = {
            input,
            range: plainSelection(value, plain, [
              selectionStart ?? value.length,
              selectionEnd ?? value.length,
            ]),
          };
          setDraft(plain);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setDraft(undefined);
          onBlur?.(e);
        }}
        onChange={(e) => {
          const input = e.target;
          const parsed = parseAmountText(input.value, { nonNegative });
          if (parsed.kind !== "invalid") {
            enter(input.value, amountOf(parsed));
            return;
          }
          // React puts the old text back once this returns, which moves the
          // caret to the end; put back the caret or selection it had.
          const selection = selectionBeforeEdit(
            draft ?? "",
            input.value,
            input.selectionStart ?? input.value.length,
          );
          queueMicrotask(() => {
            input.setSelectionRange(...selection);
          });
        }}
        onPaste={(e) => {
          onPaste?.(e);
          if (e.defaultPrevented) return;
          // A paste that leaves more than two decimal places is rounded to
          // cents as it enters, rather than refused like a typed third digit.
          const { selectionEnd, selectionStart, value } = e.currentTarget;
          const text =
            value.slice(0, selectionStart ?? value.length) +
            e.clipboardData.getData("text") +
            value.slice(selectionEnd ?? value.length);
          if (parseAmountText(text, { nonNegative }).kind !== "invalid") return;
          const parsed = parseAmountText(text, {
            nonNegative,
            roundToCents: true,
          });
          // Text that isn't an amount is refused here too, which leaves the
          // selection exactly as it was.
          e.preventDefault();
          if (parsed.kind !== "amount") return;
          enter(parsed.amount.toString(), parsed.amount);
        }}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          const direction = STEP_DIRECTIONS[e.key];
          // With a modifier held the arrows keep their text-editing meaning,
          // such as Shift+Up to select to the start.
          const modified = e.altKey || e.ctrlKey || e.metaKey || e.shiftKey;
          if (direction === undefined || modified || e.defaultPrevented) return;
          e.preventDefault();
          const stepped = stepAmount(amount, direction);
          // Stepping an empty amount that can't be negative down leaves it
          // empty, rather than entering 0.
          if (nonNegative && stepped < 0 && amount === undefined) return;
          const next = nonNegative ? Math.max(0, stepped) : stepped;
          enter(next.toString(), next);
        }}
        {...props}
      />
    </div>
  );
}
