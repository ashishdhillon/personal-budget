/** Rounds to whole cents, so leftover float dust never shows as an amount. */
export function toCents(amount: number): number {
  return Math.round(amount * 100) / 100;
}

/**
 * An amount in dollars as a whole number of cents, for exact integer
 * arithmetic. Unlike `toCents`, the result is in cents, not dollars.
 */
export function dollarsToWholeCents(amount: number): number {
  return Math.round(amount * 100);
}
