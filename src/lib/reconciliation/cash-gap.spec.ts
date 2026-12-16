import { describe, expect, it } from "vitest";

import { calculateCashGap } from "@/lib/reconciliation/cash-gap";

describe("calculateCashGap", () => {
  it.each([
    ["is the cash needed beyond what's available", 1000, 300, 800],
    ["is zero when there is exactly enough", 1800, 300, 0],
    ["is zero when there is cash to spare", 5000, 300, 0],
    ["counts an overdrawn total as more to find", -200, 0, 1700],
  ])("%s", (_name, availableCash, longTermMinimum, expected) => {
    expect(
      calculateCashGap({
        availableCash,
        longTermMinimum,
        reserveTarget: 500,
        shortTermTarget: 1000,
      }),
    ).toBe(expected);
  });

  it("ignores float dust below a cent", () => {
    expect(
      calculateCashGap({
        availableCash: 0.3,
        longTermMinimum: 0,
        reserveTarget: 0.1,
        shortTermTarget: 0.2,
      }),
    ).toBe(0);
  });
});
