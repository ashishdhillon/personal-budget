import { describe, expect, it } from "vitest";

import { applyDepositSplit } from "@/lib/reconciliation/deposit-split";

describe("applyDepositSplit — no cash cap", () => {
  it("deposits entirely into cash when there is no cash cap", () => {
    const result = applyDepositSplit({
      cashBalance: 100,
      cashCap: undefined,
      depositAmount: 500,
      investmentBalance: 0,
    });
    expect(result.cashBalance).toBe(600);
    expect(result.investmentBalance).toBe(0);
  });

  it("preserves an existing investment balance when there is no cash cap", () => {
    const result = applyDepositSplit({
      cashBalance: 0,
      cashCap: undefined,
      depositAmount: 300,
      investmentBalance: 150,
    });
    expect(result.cashBalance).toBe(300);
    expect(result.investmentBalance).toBe(150);
  });
});

describe("applyDepositSplit — cash below cap", () => {
  it("deposits entirely into cash when the deposit fits within the remaining cap space", () => {
    const result = applyDepositSplit({
      cashBalance: 200,
      cashCap: 1000,
      depositAmount: 300,
      investmentBalance: 0,
    });
    expect(result.cashBalance).toBe(500);
    expect(result.investmentBalance).toBe(0);
  });

  it("fills cash to the cap and overflows the remainder into investment", () => {
    const result = applyDepositSplit({
      cashBalance: 700,
      cashCap: 1000,
      depositAmount: 500,
      investmentBalance: 50,
    });
    expect(result.cashBalance).toBe(1000);
    expect(result.investmentBalance).toBe(250);
  });

  it("fills cash exactly to the cap with no overflow when the deposit matches the remaining space", () => {
    const result = applyDepositSplit({
      cashBalance: 600,
      cashCap: 1000,
      depositAmount: 400,
      investmentBalance: 0,
    });
    expect(result.cashBalance).toBe(1000);
    expect(result.investmentBalance).toBe(0);
  });

  it("fills the cash still below the cap from current cash on a later deposit", () => {
    const result = applyDepositSplit({
      cashBalance: 850,
      cashCap: 1000,
      depositAmount: 500,
      investmentBalance: 1000,
    });
    expect(result).toEqual({ cashBalance: 1000, investmentBalance: 1350 });
  });
});

describe("applyDepositSplit — cash at or above cap", () => {
  it("deposits entirely into investment when cash is already at the cap", () => {
    const result = applyDepositSplit({
      cashBalance: 1000,
      cashCap: 1000,
      depositAmount: 200,
      investmentBalance: 100,
    });
    expect(result.cashBalance).toBe(1000);
    expect(result.investmentBalance).toBe(300);
  });

  it("deposits entirely into investment when cash already exceeds the cap", () => {
    const result = applyDepositSplit({
      cashBalance: 1200,
      cashCap: 1000,
      depositAmount: 150,
      investmentBalance: 0,
    });
    expect(result.cashBalance).toBe(1200);
    expect(result.investmentBalance).toBe(150);
  });
});

describe("applyDepositSplit — overspent cash", () => {
  it("repays negative cash first when there is no cap", () => {
    const result = applyDepositSplit({
      cashBalance: -25,
      cashCap: undefined,
      depositAmount: 100,
      investmentBalance: 0,
    });
    expect(result).toEqual({ cashBalance: 75, investmentBalance: 0 });
  });

  it("repays negative cash, fills to the cap, then invests the rest", () => {
    const result = applyDepositSplit({
      cashBalance: -50,
      cashCap: 100,
      depositAmount: 250,
      investmentBalance: 0,
    });
    expect(result).toEqual({ cashBalance: 100, investmentBalance: 100 });
  });

  it("leaves cash negative when the deposit does not cover the overspending", () => {
    const result = applyDepositSplit({
      cashBalance: -50,
      cashCap: 100,
      depositAmount: 20,
      investmentBalance: 0,
    });
    expect(result).toEqual({ cashBalance: -30, investmentBalance: 0 });
  });

  it("puts the overspending plus the cap into cash before investing", () => {
    const result = applyDepositSplit({
      cashBalance: -150,
      cashCap: 1000,
      depositAmount: 2000,
      investmentBalance: 0,
    });
    expect(result).toEqual({ cashBalance: 1000, investmentBalance: 850 });
  });
});
