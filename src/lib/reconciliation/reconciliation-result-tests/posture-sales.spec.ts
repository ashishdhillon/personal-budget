import { describe, expect, it } from "vitest";

import { Posture } from "@/lib/firebase/schema/investments";
import {
  checking,
  moneyMarket,
  resultOf,
  savings,
} from "@/lib/reconciliation/reconciliation-result-tests/fixtures";
import type { ReconciliationInputs } from "@/lib/reconciliation/reconciliation-types";

const { Aggressive, Balanced, Conservative } = Posture;

/** $5,000 in cash, $1,000 invested by the ledgers, and no expenses. */
function makeMonthInputs({
  ahead = 0,
  cashNeeded = 5000,
  ledgerCash = 0,
  ledgerTarget = 0,
  posture,
}: {
  ahead?: number;
  cashNeeded?: number;
  ledgerCash?: number;
  ledgerTarget?: number;
  posture: Posture;
}): Partial<ReconciliationInputs> {
  return {
    accountBalances: { checking: 1000, mm: 2000, savings: 2000 },
    accounts: [
      { ...checking, targetFloat: 1000 },
      { ...savings, targetFloat: cashNeeded - ledgerCash - 1000 },
      moneyMarket,
    ],
    expenseAmounts: {},
    expenses: [],
    holdingBalances: { fund: 1000 + ahead },
    holdings: [{ id: "fund", targetPercent: 100 }],
    ledgers: [
      {
        cashBalance: ledgerCash,
        investmentBalance: 1000,
        ledgerId: "ledger",
        monthlyInvestmentTarget: ledgerTarget,
      },
    ],
    posture,
  };
}

describe("calculateReconciliation — sales by posture", () => {
  // The examples in issue #707: no trade called for by the ledgers.
  it.each([
    [Aggressive, 5200, 400, -200, 0],
    [Balanced, 5200, 400, 0, 200],
    [Conservative, 5200, 400, -400, 0],
    [Aggressive, 5600, 400, -400, 200],
    [Balanced, 5600, 400, 0, 600],
    [Conservative, 5600, 400, -400, 200],
    [Aggressive, 4500, 400, 0, 0],
    [Balanced, 4500, 400, 0, 0],
    [Conservative, 4500, 400, -400, 0],
    [Aggressive, 5200, -100, 0, 200],
    [Balanced, 5200, -100, 0, 200],
    [Conservative, 5200, -100, 0, 200],
  ])(
    "%s, needing $%d and ahead by $%d, trades %d and is short $%d",
    (posture, cashNeeded, ahead, recommendedInvestment, cashGap) => {
      expect(
        resultOf(makeMonthInputs({ ahead, cashNeeded, posture })),
      ).toMatchObject({
        cashGap,
        recommendedInvestment,
      });
    },
  );

  it.each([Aggressive, Balanced, Conservative])(
    "recommends no %s trade without ledgers, and still shows the cash gap",
    (posture) => {
      expect(
        resultOf({
          ...makeMonthInputs({ ahead: 400, cashNeeded: 5200, posture }),
          ledgers: [],
        }),
      ).toMatchObject({ cashGap: 200, recommendedInvestment: 0 });
    },
  );

  it("follows the posture when the ledgers hold nothing in investments", () => {
    expect(
      resultOf({
        ...makeMonthInputs({ posture: Conservative }),
        holdingBalances: { fund: 400 },
        ledgers: [
          {
            cashBalance: 0,
            investmentBalance: 0,
            ledgerId: "ledger",
            monthlyInvestmentTarget: 0,
          },
        ],
      }).recommendedInvestment,
    ).toBe(-400);
  });

  it("counts the cash the ledgers hold toward an Aggressive sale", () => {
    expect(
      resultOf(
        makeMonthInputs({
          ahead: 400,
          cashNeeded: 5200,
          ledgerCash: 500,
          posture: Aggressive,
        }),
      ).recommendedInvestment,
    ).toBe(-200);
  });

  it("makes an Aggressive buy in full and shows the cash it leaves short", () => {
    // $200 of cash to spare. The holdings haven't received the buy yet.
    expect(
      resultOf(
        makeMonthInputs({
          ahead: -300,
          cashNeeded: 4800,
          ledgerTarget: 300,
          posture: Aggressive,
        }),
      ),
    ).toMatchObject({ cashGap: 100, recommendedInvestment: 300 });
  });
});

describe("calculateReconciliation — trade breakdown", () => {
  it("keeps the figures the trade was worked out from, gap before the trade", () => {
    expect(
      resultOf(
        makeMonthInputs({ ahead: 400, cashNeeded: 5200, posture: Aggressive }),
      ).trade,
    ).toEqual({
      ahead: 400,
      alreadyInvestedThisMonth: 0,
      amount: -200,
      cashGap: 200,
      ledgerTarget: 0,
      margin: 400,
      posture: Aggressive,
      rule: "aggressiveSale",
    });
  });
});
