/** Rounds to whole cents, so leftover float dust never shows as an amount. */
export function toCents(amount: number): number {
  return Math.round(amount * 100) / 100;
}
