import { describe, expect, it } from "vitest";

import { totalMonthlyAmount } from "@/lib/annuity-totals";

describe("totalMonthlyAmount", () => {
  it("adds every annuity's monthly amount", () => {
    expect(
      totalMonthlyAmount([{ monthlyAmount: 420 }, { monthlyAmount: 15.5 }]),
    ).toBe(435.5);
  });
});
