import { describe, expect, it } from "vitest";

import { hasInvestmentSplit } from "@/lib/ledgers/investment-split";

describe("hasInvestmentSplit", () => {
  it("is false with no cash cap and no investment balance", () => {
    expect(
      hasInvestmentSplit({ cashCap: undefined, investmentBalance: 0 }),
    ).toBe(false);
  });

  it("is true with a cash cap and no investment balance", () => {
    expect(hasInvestmentSplit({ cashCap: 500, investmentBalance: 0 })).toBe(
      true,
    );
  });

  it("is true with a cash cap of zero", () => {
    expect(hasInvestmentSplit({ cashCap: 0, investmentBalance: 0 })).toBe(true);
  });

  it("is true with a positive investment balance and no cash cap", () => {
    expect(
      hasInvestmentSplit({ cashCap: undefined, investmentBalance: 25 }),
    ).toBe(true);
  });

  it("is true with a negative investment balance and no cash cap", () => {
    expect(
      hasInvestmentSplit({ cashCap: undefined, investmentBalance: -25 }),
    ).toBe(true);
  });
});
