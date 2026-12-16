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

export const monthYearFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
});

export const signedCurrencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  signDisplay: "exceptZero",
});

/** A date and time, as the user's own locale writes them. */
export const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});
