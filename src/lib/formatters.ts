export const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

/**
 * A USD amount with a true minus sign (U+2212) rather than a hyphen, so a
 * negative amount never breaks across lines between the sign and the "$".
 */
export function formatCurrency(amount: number): string {
  return currencyFormatter.format(amount).replace("-", "\u2212");
}

/**
 * A dollar amount with no currency symbol ("1,200.00"), for text shown beside
 * a separate `$`, such as a `CurrencyInput` placeholder.
 */
export const currencyAmountFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
});

// Date formatters live in `@/lib/dates`. This re-export is transitional
// (#804): it keeps an import in a file open PR #790 rewrites working, and goes
// once that import moves to `@/lib/dates`.
export { monthYearFormatter } from "@/lib/dates";

export const signedCurrencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  signDisplay: "exceptZero",
});

/**
 * A USD amount that always shows its sign, "+" or a true minus sign (U+2212),
 * except for zero, which shows none.
 */
export function formatSignedCurrency(amount: number): string {
  return signedCurrencyFormatter.format(amount).replace("-", "−");
}
