/** What a `CurrencyInput`'s text means as an amount. */
export type AmountText =
  { amount: number; kind: "amount" } | { kind: "empty" } | { kind: "invalid" };

export interface ParseAmountTextOptions {
  /** Treat a minus sign as invalid, for an amount that can't be negative. */
  nonNegative?: boolean;
}

// An optional minus, digits, and at most one decimal point. Commas, a `$` and
// spaces are dropped first, so a pasted "$1,250.75" reads as 1250.75.
const AMOUNT_PATTERN = /^-?\d*\.?\d*$/;
const IGNORED_CHARACTERS = /[\s$,]/g;

/**
 * Reads the text typed or pasted into a `CurrencyInput`. Text with no digits
 * yet ("", "-", ".") is empty, so a half-typed amount clears the value the way
 * a numeric input does; anything else that isn't a number is invalid.
 */
export function parseAmountText(
  text: string,
  { nonNegative = false }: ParseAmountTextOptions = {},
): AmountText {
  const stripped = text.replace(IGNORED_CHARACTERS, "");
  if (!AMOUNT_PATTERN.test(stripped)) return { kind: "invalid" };
  if (nonNegative && stripped.startsWith("-")) return { kind: "invalid" };
  if (!/\d/.test(stripped)) return { kind: "empty" };
  return { amount: Number(stripped), kind: "amount" };
}
