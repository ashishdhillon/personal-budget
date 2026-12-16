import { describe, expect, it } from "vitest";

import { dollarsToWholeCents, toCents } from "@/lib/reconciliation/to-cents";

describe("toCents", () => {
  it("rounds dollars to whole cents, still in dollars", () => {
    expect(toCents(0.1 + 0.2)).toBe(0.3);
  });
});

describe("dollarsToWholeCents", () => {
  it("gives dollars as a whole number of cents", () => {
    expect(dollarsToWholeCents(12.345)).toBe(1235);
  });
});
