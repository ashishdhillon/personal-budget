import { z } from "zod";

/**
 * A fractional order key: a string of base-62 digits read as a fraction
 * between 0 and 1. Keys sort as plain strings, and there is always room for
 * another key between two of them, so placing an item rewrites only its own
 * key. A key never ends in "0", so each fraction has one spelling.
 */
export type OrderKey = string;

// In ASCII order, so keys compare correctly as plain strings (JS `<` and RTDB
// `orderByChild` alike).
const DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

const ORDER_KEY_PATTERN = /^[0-9A-Za-z]*[1-9A-Za-z]$/;

export function isOrderKey(value: string): boolean {
  return ORDER_KEY_PATTERN.test(value);
}

export const orderKeySchema = z
  .string()
  .refine(isOrderKey, { error: "Expected a base-62 fractional order key" });

function digitAt(key: string, index: number): number {
  return DIGITS.indexOf(key.charAt(index));
}

/** A key strictly between `low` and `high`; `""` is 0 and `undefined` is 1. */
function midpoint(low: string, high: string | undefined): string {
  if (high !== undefined) {
    let shared = 0;
    while ((low.charAt(shared) || "0") === high.charAt(shared)) shared++;
    if (shared > 0) {
      return (
        high.slice(0, shared) + midpoint(low.slice(shared), high.slice(shared))
      );
    }
  }
  const lowDigit = low ? digitAt(low, 0) : 0;
  const highDigit = high === undefined ? DIGITS.length : digitAt(high, 0);
  if (highDigit - lowDigit > 1) {
    return DIGITS.charAt(Math.round((lowDigit + highDigit) / 2));
  }
  if (high !== undefined && high.length > 1) return high.slice(0, 1);
  return DIGITS.charAt(lowDigit) + midpoint(low.slice(1), undefined);
}

/**
 * A key that sorts after `before` and before `after`. Leave either out for an
 * open end. Throws when either is not an order key or `before` is not below
 * `after`.
 */
export function orderKeyBetween(before?: OrderKey, after?: OrderKey): OrderKey {
  for (const key of [before, after]) {
    if (key !== undefined && !isOrderKey(key)) {
      throw new Error(`Invalid order key: ${key}`);
    }
  }
  if (before !== undefined && after !== undefined && before >= after) {
    throw new Error(`Order key ${before} is not below ${after}`);
  }
  return midpoint(before ?? "", after);
}
