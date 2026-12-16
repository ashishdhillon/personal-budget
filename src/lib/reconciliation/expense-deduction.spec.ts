import { describe, expect, it } from "vitest";

import { applyExpenseDeduction } from "@/lib/reconciliation/expense-deduction";

describe("applyExpenseDeduction — cash covers the expense", () => {
  it("deducts entirely from cash when cash is sufficient", () => {
    const result = applyExpenseDeduction({
      cashBalance: 500,
      expenseAmount: 200,
      investmentBalance: 300,
    });
    expect(result.cashBalance).toBe(300);
    expect(result.investmentBalance).toBe(300);
  });

  it("reduces cash to zero when the expense exactly matches the cash balance", () => {
    const result = applyExpenseDeduction({
      cashBalance: 400,
      expenseAmount: 400,
      investmentBalance: 100,
    });
    expect(result.cashBalance).toBe(0);
    expect(result.investmentBalance).toBe(100);
  });
});

describe("applyExpenseDeduction — expense exceeds cash", () => {
  it("exhausts cash and deducts the remainder from investment", () => {
    const result = applyExpenseDeduction({
      cashBalance: 200,
      expenseAmount: 350,
      investmentBalance: 500,
    });
    expect(result.cashBalance).toBe(0);
    expect(result.investmentBalance).toBe(350);
  });

  it("deducts entirely from investment when cash balance is zero", () => {
    const result = applyExpenseDeduction({
      cashBalance: 0,
      expenseAmount: 150,
      investmentBalance: 600,
    });
    expect(result.cashBalance).toBe(0);
    expect(result.investmentBalance).toBe(450);
  });
});

describe("applyExpenseDeduction — overspending", () => {
  it("makes cash negative when the ledger holds nothing", () => {
    const result = applyExpenseDeduction({
      cashBalance: 0,
      expenseAmount: 25,
      investmentBalance: 0,
    });
    expect(result.cashBalance).toBe(-25);
  });

  it("never takes investments below zero", () => {
    const result = applyExpenseDeduction({
      cashBalance: 100,
      expenseAmount: 200,
      investmentBalance: 50,
    });
    expect(result.investmentBalance).toBe(0);
  });

  it("overspends cash by what cash and investments could not cover", () => {
    const result = applyExpenseDeduction({
      cashBalance: 100,
      expenseAmount: 200,
      investmentBalance: 50,
    });
    expect(result.cashBalance).toBe(-50);
  });

  it("draws on investments before adding to cash already overspent", () => {
    const result = applyExpenseDeduction({
      cashBalance: -25,
      expenseAmount: 10,
      investmentBalance: 40,
    });
    expect(result).toEqual({ cashBalance: -25, investmentBalance: 30 });
  });

  it("adds a second expense to cash already overspent", () => {
    const result = applyExpenseDeduction({
      cashBalance: -25,
      expenseAmount: 10,
      investmentBalance: 0,
    });
    expect(result).toEqual({ cashBalance: -35, investmentBalance: 0 });
  });
});
