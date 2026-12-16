/**
 * The per-account data subtrees, keyed by account `key`, shaped exactly as the
 * Firebase layer stores them under `/users/{uid}/` (see docs/database-schema.md).
 * Deterministic keys + fixed timestamps keep re-runs byte-identical, except the
 * active user's current-month deposit, which is dated in the month the seed runs.
 *
 * Shared by scripts/seed-staging.mjs, which Node runs directly, and the local
 * test users: keep this file free of imports and of non-erasable TypeScript.
 */
export function buildProfiles() {
  // The Investments page summarizes the current month, so one deposit is dated
  // in the local month the seed runs (the page asks for the browser's local
  // month), on the 1st at UTC midnight as deposits are stored. Re-running in a
  // later month moves it.
  const now = new Date();
  const thisMonth = new Date(
    Date.UTC(now.getFullYear(), now.getMonth(), 1),
  ).toISOString();
  return {
    new: {},
    active: {
      budgetLedgers: {
        "car-maintenance": { name: "Car Maintenance", cashCap: 2000 },
        "emergency-fund": { name: "Emergency Fund" },
        "long-term": { name: "Long-term Savings", cashCap: 1000 },
      },
      budgetLedgerTransactions: {
        "car-maintenance": {
          "tx-1": {
            type: "deposit",
            date: "2026-01-05T00:00:00.000Z",
            amount: 300,
            description: "Monthly set-aside",
          },
          "tx-2": {
            type: "expense",
            date: "2026-02-14T00:00:00.000Z",
            amount: 180,
            description: "Oil change + tires",
          },
        },
        "emergency-fund": {
          "tx-1": {
            type: "deposit",
            date: "2026-01-01T00:00:00.000Z",
            amount: 1500,
            description: "Initial funding",
          },
          // The first purchase towards the Vacation goal, linked from it. At
          // noon UTC it falls on Mar 9 in every US timezone, as the purchase
          // does.
          "tx-2": {
            type: "expense",
            date: "2026-03-09T12:00:00.000Z",
            amount: 400,
            description: "Airfare",
            goalId: "vacation",
            notes: "Lisbon, return. Booking ref QX4T7B",
          },
          // The one purchase of the closed Concert tickets goal.
          "tx-3": {
            type: "expense",
            date: "2026-02-20T12:00:00.000Z",
            amount: 150,
            description: "Concert tickets",
            goalId: "concert-tickets",
          },
        },
        "long-term": {
          "tx-1": {
            type: "deposit",
            date: "2026-01-10T00:00:00.000Z",
            amount: 3000,
            description: "Opening balance",
          },
          "tx-2": {
            type: "deposit",
            date: thisMonth,
            amount: 600,
            description: "Monthly contribution",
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
      budgetLedgerSavingsGoals: {
        "emergency-fund": {
          "three-month-buffer": {
            name: "Three-month buffer",
            targetAmount: 9000,
            fundedAmount: 1500,
            priority: 1,
            kind: "single",
          },
          // Partly bought: $400 of its $900 funding is spent on airfare.
          vacation: {
            name: "Vacation",
            targetAmount: 3000,
            fundedAmount: 900,
            priority: 2,
            kind: "multi",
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
            fundedAmount: 150,
            priority: 3,
            kind: "single",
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
      budgetLedgerSavingsGoals: {
        "capped-savings": {
          "fully-funded": {
            name: "Fully-funded goal",
            targetAmount: 1200,
            fundedAmount: 1200,
            priority: 1,
            kind: "single",
          },
        },
      },
    },
  };
}
