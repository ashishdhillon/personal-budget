/**
 * The per-account data subtrees, keyed by account `key`, shaped exactly as the
 * Firebase layer stores them under `/users/{uid}/` (see docs/database-schema.md).
 * Deterministic keys + fixed timestamps keep re-runs byte-identical, except the
 * active user's current-month deposit and its reconciliations (this month,
 * last month and the closed month before it), which are dated from the month
 * the seed runs.
 *
 * Shared by scripts/seed-staging.mjs, which Node runs directly, and the local
 * test users: keep this file free of imports and of non-erasable TypeScript.
 */
export function buildProfiles() {
  // The Investments page summarizes the current month, so one deposit is dated
  // the 1st of the local month the seed runs (the page asks for the browser's
  // local month). Re-running in a later month moves it. Transaction dates are
  // YYYY-MM-DD calendar days, and each transaction's createdAt is noon UTC on
  // its day. A transaction alone on its day has the first order key, "V"; a
  // second one on the same day sorts after it with "l".
  const now = new Date();
  const thisMonth = `${String(now.getFullYear())}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
  const reconciliationMonth = thisMonth.slice(0, 7);
  const monthOf = (offset: number) => {
    const first = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    return `${String(first.getFullYear())}-${String(first.getMonth() + 1).padStart(2, "0")}`;
  };
  const lastMonth = monthOf(-1);
  const closedMonth = monthOf(-2);
  return {
    new: {},
    active: {
      budgetLedgers: {
        // The cap was raised from $250 on Feb 1 (#750). January's $300
        // deposit keeps the split it had then, $250 cash and $50 invested, so
        // the ledger holds $70 cash and $50 invested after February's expense.
        "car-maintenance": {
          name: "Car Maintenance",
          cashCap: 2000,
          priorSettings: { "2026-02-01": { cashCap: 250 } },
        },
        "emergency-fund": { name: "Emergency Fund" },
        "long-term": { name: "Long-term Savings", cashCap: 1000 },
      },
      budgetLedgerTransactions: {
        "car-maintenance": {
          "tx-1": {
            type: "deposit",
            date: "2026-01-05",
            amount: 300,
            description: "Monthly set-aside",
            createdAt: "2026-01-05T12:00:00.000Z",
            order: "V",
          },
          "tx-2": {
            type: "expense",
            date: "2026-02-14",
            amount: 180,
            description: "Oil change + tires",
            createdAt: "2026-02-14T12:00:00.000Z",
            order: "V",
          },
        },
        "emergency-fund": {
          "tx-1": {
            type: "deposit",
            date: "2026-01-01",
            amount: 1500,
            description: "Initial funding",
            createdAt: "2026-01-01T12:00:00.000Z",
            order: "V",
          },
          // The first purchase towards the Vacation goal, linked from it, on
          // the purchase's day.
          "tx-2": {
            type: "expense",
            date: "2026-03-09",
            amount: 400,
            description: "Airfare",
            createdAt: "2026-03-09T12:00:00.000Z",
            order: "V",
            goalId: "vacation",
            notes: "Lisbon, return. Booking ref QX4T7B",
          },
          // The one purchase of the closed Concert tickets goal.
          "tx-3": {
            type: "expense",
            date: "2026-02-20",
            createdAt: "2026-02-20T12:00:00.000Z",
            order: "V",
            amount: 150,
            description: "Concert tickets",
            goalId: "concert-tickets",
          },
        },
        "long-term": {
          "tx-1": {
            type: "deposit",
            date: "2026-01-10",
            amount: 3000,
            description: "Opening balance",
            createdAt: "2026-01-10T12:00:00.000Z",
            order: "V",
          },
          // An expense larger than the ledger's cash and a deposit that covers
          // it, on one day. The day nets to zero, so the balance is unchanged
          // and nothing is sold from investment, whatever the entry order.
          "tx-3": {
            type: "expense",
            date: "2026-03-02",
            amount: 1200,
            description: "Emergency repair",
            createdAt: "2026-03-02T12:00:00.000Z",
            order: "V",
          },
          "tx-4": {
            type: "deposit",
            date: "2026-03-02",
            amount: 1200,
            description: "Cover the repair",
            createdAt: "2026-03-02T12:05:00.000Z",
            order: "l",
          },
          "tx-2": {
            type: "deposit",
            date: thisMonth,
            amount: 600,
            description: "Monthly contribution",
            createdAt: `${thisMonth}T12:00:00.000Z`,
            order: "V",
          },
        },
      },
      investmentAccounts: {
        "us-stocks": {
          name: "US Stocks",
          targetPercent: 60,
        },
        bonds: { name: "Bonds", targetPercent: 40 },
      },
      settings: { reconciliationPosture: "balanced" },
      // This month is partly entered on Reconcile: the savings balance, the
      // store card and the holdings are still blank, so there is no
      // recommendation until they are.
      //
      // Last month is fully entered and not closed: the app closes it on the
      // first visit once it has ended everywhere (12:00 UTC on this month's
      // 1st). The month before is closed already, as the setup stood then:
      // the electric bill was named "Electric" and estimated, and rent was
      // $1,750. Its outcome is what the engine works out from those inputs
      // (`staging-closed-month.spec.ts` pins it).
      reconciliations: {
        [reconciliationMonth]: {
          accountBalances: { "pursue-checking": 3200 },
          cardBalances: {
            "pursue-rewards": { statementBalance: 410, totalBalance: 520 },
          },
          expenseAmounts: { electric: 115 },
          updatedAt: `${thisMonth}T12:00:00.000Z`,
        },
        [lastMonth]: {
          accountBalances: { "alley-savings": 12000, "pursue-checking": 3000 },
          cardBalances: {
            "pursue-rewards": { statementBalance: 400, totalBalance: 480 },
            "store-card": { statementBalance: 0, totalBalance: 0 },
          },
          expenseAmounts: { "car-insurance": 650, electric: 130 },
          holdingBalances: { bonds: 4600, "us-stocks": 6900 },
          updatedAt: `${lastMonth}-28T12:00:00.000Z`,
        },
        [closedMonth]: {
          accountBalances: { "alley-savings": 12700, "pursue-checking": 4800 },
          alreadyInvestedThisMonth: 0,
          cardBalances: {
            "pursue-rewards": { statementBalance: 380, totalBalance: 460 },
            "store-card": { statementBalance: 0, totalBalance: 0 },
          },
          expenseAmounts: { "car-insurance": 650 },
          holdingBalances: { bonds: 4400, "us-stocks": 6500 },
          updatedAt: `${closedMonth}-27T12:00:00.000Z`,
          closed: {
            closedAt: `${lastMonth}-01T12:00:00.000Z`,
            posture: "balanced",
            accounts: [
              { id: "alley-savings", name: "Alley Savings", balance: 12700 },
              { id: "pursue-checking", name: "Pursue Checking", balance: 4800 },
            ],
            alreadyInvested: 0,
            cards: [
              {
                id: "pursue-rewards",
                name: "Pursue Rewards Card",
                statementBalance: 380,
                totalBalance: 460,
              },
              {
                id: "store-card",
                name: "Store Card",
                statementBalance: 0,
                totalBalance: 0,
              },
            ],
            expenses: [
              { id: "car-insurance", name: "Car Insurance", amount: 650 },
              {
                id: "electric",
                name: "Electric",
                amount: 110,
                estimated: true,
              },
              { id: "rent", name: "Rent", amount: 1750 },
            ],
            holdings: [
              { id: "bonds", name: "Bonds", balance: 4400 },
              { id: "us-stocks", name: "US Stocks", balance: 6500 },
            ],
            outcome: {
              completeness: { isComplete: true },
              estimatedExpenseIds: ["electric"],
              holdingsNeeded: false,
              result: {
                cashBalances: { longTerm: 0, reserve: 12700, shortTerm: 4800 },
                cashGap: 0,
                grossInvestmentTarget: 0,
                investmentMargin: 8850,
                ledgerCash: 2020,
                recommendedInvestment: 0,
                tierTargets: {
                  longTerm: 2030,
                  reserve: 10730,
                  shortTerm: 4740,
                },
                tierTransfers: [
                  { amount: 60, from: "short-term", to: "long-term" },
                  { amount: 1970, from: "reserve", to: "long-term" },
                ],
                trade: {
                  ahead: 8850,
                  alreadyInvestedThisMonth: 0,
                  amount: 0,
                  cashGap: 0,
                  ledgerTarget: 0,
                  margin: 8850,
                  posture: "balanced",
                  rule: "balancedNone",
                },
                unallocatedCash: 10,
              },
            },
          },
        },
      },
      // Funding is derived from the ledger's transactions: the $1,500 deposit
      // splits by priority, and Concert tickets, full at $150, passes the rest
      // on, so the buffer has $900 and Vacation $450.
      budgetLedgerSavingsGoals: {
        "emergency-fund": {
          "three-month-buffer": {
            name: "Three-month buffer",
            targetAmount: 9000,
            priority: 1,
            kind: "single",
            createdAt: "2026-01-01",
          },
          // Partly bought: $400 of its $450 funding is spent on airfare.
          vacation: {
            name: "Vacation",
            targetAmount: 3000,
            priority: 2,
            kind: "multi",
            createdAt: "2026-01-01",
            purchases: {
              airfare: {
                amount: 400,
                date: "2026-03-09",
                transactionId: "tx-2",
              },
            },
          },
          // Closed by its one purchase; listed under Completed Goals. A
          // closed goal's priority no longer counts.
          "concert-tickets": {
            name: "Concert tickets",
            targetAmount: 150,
            priority: 3,
            kind: "single",
            createdAt: "2026-01-01",
            closedAt: "2026-02-20",
            purchases: {
              tickets: {
                amount: 150,
                date: "2026-02-20",
                transactionId: "tx-3",
              },
            },
          },
        },
      },
      annuities: {
        webflix: {
          name: "Webflix",
          monthlyAmount: 15.49,
          startDate: "2025-06-01T00:00:00.000Z",
          durationMonths: null,
        },
        "car-loan": {
          name: "Car Loan",
          monthlyAmount: 420,
          startDate: "2024-09-01T00:00:00.000Z",
          durationMonths: 60,
        },
      },
      reconciliationAccounts: {
        "pursue-checking": {
          name: "Pursue Checking",
          tier: "short-term",
          targetFloat: 2500,
        },
        "alley-savings": {
          name: "Alley Savings",
          tier: "reserve",
          targetFloat: 10000,
        },
      },
      creditCards: {
        "pursue-rewards": { name: "Pursue Rewards Card" },
        "store-card": { name: "Store Card" },
      },
      reconciliationExpenses: {
        // An older setting the app no longer offers, so its note can be seen.
        "car-insurance": {
          name: "Car Insurance",
          type: "running-balance",
          typicalAmount: 650,
        },
        electric: {
          name: "Electric Bill",
          type: "statement-balance",
          typicalAmount: 120,
        },
        gym: {
          cardId: "pursue-rewards",
          name: "Gym Membership",
          type: "not-set-aside",
          typicalAmount: 40,
        },
        rent: {
          isFixed: true,
          name: "Rent",
          type: "statement-balance",
          typicalAmount: 1800,
        },
      },
    },
    edge: {
      budgetLedgers: {
        "capped-savings": { name: "Capped Savings", cashCap: 500 },
      },
      budgetLedgerTransactions: {
        "capped-savings": {
          "tx-1": {
            type: "deposit",
            date: "2026-01-05",
            amount: 1200,
            description: "Lump sum",
            createdAt: "2026-01-05T12:00:00.000Z",
            order: "V",
          },
        },
      },
      // Funded in full by the deposit, though $700 of it sits in investments:
      // its target is above the ledger's cash cap, which the app warns about.
      budgetLedgerSavingsGoals: {
        "capped-savings": {
          "fully-funded": {
            name: "Fully-funded goal",
            targetAmount: 1200,
            priority: 1,
            kind: "single",
            createdAt: "2026-01-01",
          },
        },
      },
    },
  };
}
