import { toCents } from "@/lib/reconciliation/to-cents";

/** What a `CurrencyInput`'s text means as an amount. */
export type AmountText =
  { amount: number; kind: "amount" } | { kind: "empty" } | { kind: "invalid" };

export interface ParseAmountTextOptions {
  /** Treat a minus sign as invalid, for an amount that can't be negative. */
  nonNegative?: boolean;
  /**
   * Round text with more than two decimal places to whole cents, as for a
   * pasted value, instead of treating it as invalid, as for typing.
   */
  roundToCents?: boolean;
}

// An optional minus, digits, and at most one decimal point. Commas, a `$` and
// spaces are dropped first, so a pasted "$1,250.75" reads as 1250.75.
const AMOUNT_PATTERN = /^-?\d*(\.\d*)?$/;
const IGNORED_CHARACTERS = /[\s$,]/g;
const CENT_DIGITS = 2;

/**
 * Reads the text typed or pasted into a `CurrencyInput`. Text with no digits
 * yet ("", "-", ".") is empty, so a half-typed amount clears the value the way
 * a numeric input does; anything else that isn't a number is invalid. An
 * amount never has more than two decimal places, so what is saved is always
 * exactly what the input shows.
 */
export function parseAmountText(
  text: string,
  { nonNegative = false, roundToCents = false }: ParseAmountTextOptions = {},
): AmountText {
  const stripped = text.replace(IGNORED_CHARACTERS, "");
  const match = AMOUNT_PATTERN.exec(stripped);
  if (match === null) return { kind: "invalid" };
  if (nonNegative && stripped.startsWith("-")) return { kind: "invalid" };
  if (!/\d/.test(stripped)) return { kind: "empty" };
  // `+ 0` turns "-0" into 0, so it never shows as "-0.00".
  const amount = Number(stripped) + 0;
  const decimals = (match[1]?.length ?? 1) - 1;
  if (decimals <= CENT_DIGITS) return { amount, kind: "amount" };
  return roundToCents
    ? { amount: toCents(amount) + 0, kind: "amount" }
    : { kind: "invalid" };
}
