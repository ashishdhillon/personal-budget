import { describe, expect, it } from "vitest";

import { calculateReconciliation } from "../reconciliation-result";
import {
  checking,
  legacyInvestment,
  makeInputs,
  moneyMarket,
  savings,
} from "./fixtures";

describe("calculateReconciliation — incomplete inputs", () => {
  it("returns no result when a cash balance is missing", () => {
    const outcome = calculateReconciliation(
      makeInputs({ accountBalances: { checking: 3000 } }),
    );
    expect(outcome.result).toBeUndefined();
  });

  it("reports which expense amounts are missing", () => {
    const outcome = calculateReconciliation(makeInputs({ expenseAmounts: {} }));
    expect(outcome.completeness.missingExpenseIds).toEqual(["rent"]);
  });

  it("reports which holding balances are missing", () => {
    const outcome = calculateReconciliation(
      makeInputs({ holdingBalances: { stocks: 200 } }),
    );
    expect(outcome.missingHoldingIds).toEqual(["bonds"]);
  });

  it("returns no result without any cash account", () => {
    const outcome = calculateReconciliation(
      makeInputs({ accountBalances: {}, accounts: [] }),
    );
    expect(outcome.result).toBeUndefined();
  });

  it("asks for holdings when the ledgers hold investment money", () => {
    const outcome = calculateReconciliation(
      makeInputs({ holdingBalances: {}, holdings: [] }),
    );
    expect(outcome.holdingsNeeded).toBe(true);
  });

  it("ignores less than a cent of investment money", () => {
    // What replaying a ledger's transactions can leave when it is all spent.
    const outcome = calculateReconciliation(
      makeInputs({
        holdingBalances: {},
        holdings: [],
        ledgers: [
          {
            cashBalance: 0,
            investmentBalance: 1.1368683772161603e-13,
            ledgerId: "ledger",
            monthlyInvestmentTarget: 0,
          },
        ],
      }),
    );
    expect(outcome.holdingsNeeded).toBe(false);
  });

  it("returns no result when the ledgers' investment money has no holdings", () => {
    const outcome = calculateReconciliation(
      makeInputs({ holdingBalances: {}, holdings: [] }),
    );
    expect(outcome.result).toBeUndefined();
  });

  it("needs no holdings when the ledgers hold no investment money", () => {
    const outcome = calculateReconciliation(
      makeInputs({
        holdingBalances: {},
        holdings: [],
        ledgers: [
          {
            cashBalance: 100,
            investmentBalance: 0,
            ledgerId: "ledger",
            monthlyInvestmentTarget: 0,
          },
        ],
      }),
    );
    expect(outcome.result).toBeDefined();
  });

  it("does not require a balance for an account outside the cash tiers", () => {
    const outcome = calculateReconciliation(
      makeInputs({
        accounts: [checking, savings, moneyMarket, legacyInvestment],
      }),
    );
    expect(outcome.result).toBeDefined();
  });
});
