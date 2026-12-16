import { describe, expect, it } from "vitest";

import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import {
  type ReconciliationExpense,
  ReconciliationExpenseType,
} from "@/lib/firebase/schema/reconciliation-expenses";
import {
  rent,
  resultOf,
} from "@/lib/reconciliation/reconciliation-result-tests/fixtures";

describe("calculateReconciliation — cash", () => {
  it("sums entered balances per cash tier", () => {
    expect(resultOf().cashBalances).toEqual({
      longTerm: 5000,
      reserve: 1000,
      shortTerm: 3000,
    });
  });

  it("takes the recommended buy out of long-term cash before targeting", () => {
    // 9000 cash − 200 invested − 2600 short-term − 2000 reserve
    expect(resultOf().tierTargets.longTerm).toBe(4200);
  });

  it("recommends transfers toward the tier targets", () => {
    expect(resultOf().tierTransfers).toEqual([
      {
        amount: 400,
        from: ReconciliationAccountTier.ShortTerm,
        to: ReconciliationAccountTier.Reserve,
      },
      {
        amount: 600,
        from: ReconciliationAccountTier.LongTerm,
        to: ReconciliationAccountTier.Reserve,
      },
    ]);
  });

  it("ignores an amount entered before an expense became NotSetAside", () => {
    const noLongerSetAside: ReconciliationExpense = {
      ...rent,
      type: ReconciliationExpenseType.NotSetAside,
    };
    expect(resultOf({ expenses: [noLongerSetAside] })).toEqual(
      resultOf({ expenseAmounts: {}, expenses: [] }),
    );
  });

  it("reports long-term cash left after the ledgers' cash portions", () => {
    expect(resultOf().unallocatedCash).toBe(4100);
  });
});

describe("calculateReconciliation — overspent ledgers", () => {
  const withLedgerCash = (cashBalance: number) =>
    resultOf({
      ledgers: [
        {
          cashBalance,
          investmentBalance: 0,
          ledgerId: "ledger",
          monthlyInvestmentTarget: 0,
        },
      ],
    });

  it("counts an overspent ledger as needing no cash", () => {
    expect(withLedgerCash(-500).ledgerCash).toBe(0);
  });

  it("does not raise unallocated cash for an overspent ledger", () => {
    expect(withLedgerCash(-500).unallocatedCash).toBe(
      withLedgerCash(0).unallocatedCash,
    );
  });

  it("does not lower another ledger's cash needed", () => {
    const { ledgerCash } = resultOf({
      ledgers: [
        {
          cashBalance: -500,
          investmentBalance: 0,
          ledgerId: "overspent",
          monthlyInvestmentTarget: 0,
        },
        {
          cashBalance: 300,
          investmentBalance: 0,
          ledgerId: "funded",
          monthlyInvestmentTarget: 0,
        },
      ],
    });
    expect(ledgerCash).toBe(300);
  });
});
