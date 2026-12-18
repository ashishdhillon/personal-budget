/**
 * The active user's reconciliations, keyed by month and dated from `now`.
 * Part of `buildProfiles` (staging-profiles.ts): Node runs this file directly,
 * so keep it free of imports and of non-erasable TypeScript.
 *
 * This month is partly entered on Reconcile: the savings balance, the
 * store card and the holdings are still blank, so there is no
 * recommendation until they are.
 *
 * Last month is fully entered and not closed: the app closes it on the
 * first visit once it has ended everywhere (12:00 UTC on this month's
 * 1st). The month before is closed already, as the setup stood then:
 * the electric bill was named "Electric" and estimated, and rent was
 * $1,750. Its outcome is what the engine works out from those inputs
 * (`staging-closed-month.spec.ts` pins it).
 *
 * The months before that are closed with only their bills entered, so the
 * expenses have a history (`olderMonths`).
 */
export function buildReconciliations(now: Date) {
  const monthOf = (offset: number) => {
    const first = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    return `${String(first.getFullYear())}-${String(first.getMonth() + 1).padStart(2, "0")}`;
  };
  const thisMonth = monthOf(0);
  const lastMonth = monthOf(-1);
  const closedMonth = monthOf(-2);
  return {
    [thisMonth]: {
      accountBalances: { "pursue-checking": 3200 },
      cardBalances: {
        "pursue-rewards": { statementBalance: 410, totalBalance: 520 },
      },
      expenseAmounts: { electric: 115 },
      updatedAt: `${thisMonth}-01T12:00:00.000Z`,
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
    ...olderMonths(monthOf),
  };
}

// What the electric bill was, by how many months ago. Undefined was never
// entered, so the month counted the expected $110. Six months ago has no
// reconciliation, and neither has any month before these.
const OLDER_ELECTRIC_BILLS: [monthsAgo: number, amount: number | undefined][] =
  [
    [3, 148.2],
    [4, 171.65],
    [5, 163.4],
    [7, 96.1],
    [8, undefined],
    [9, 104.75],
    [10, 127.3],
    [11, 139.85],
  ];

/** Closed months with their bills entered but no balances, so no result. */
function olderMonths(monthOf: (offset: number) => string) {
  return Object.fromEntries(
    OLDER_ELECTRIC_BILLS.map(([monthsAgo, electric]) => [
      monthOf(-monthsAgo),
      {
        expenseAmounts: {
          "car-insurance": 650,
          ...(electric === undefined ? {} : { electric }),
        },
        updatedAt: `${monthOf(-monthsAgo)}-27T12:00:00.000Z`,
        closed: {
          closedAt: `${monthOf(1 - monthsAgo)}-01T12:00:00.000Z`,
          posture: "balanced",
          accounts: [
            { id: "alley-savings", name: "Alley Savings" },
            { id: "pursue-checking", name: "Pursue Checking" },
          ],
          alreadyInvested: 0,
          cards: [
            { id: "pursue-rewards", name: "Pursue Rewards Card" },
            { id: "store-card", name: "Store Card" },
          ],
          expenses: [
            { id: "car-insurance", name: "Car Insurance", amount: 650 },
            {
              id: "electric",
              name: "Electric",
              amount: electric ?? 110,
              ...(electric === undefined ? { estimated: true } : {}),
            },
            { id: "rent", name: "Rent", amount: 1750 },
          ],
          holdings: [
            { id: "bonds", name: "Bonds" },
            { id: "us-stocks", name: "US Stocks" },
          ],
          outcome: {
            completeness: {
              isComplete: false,
              missingAccountIds: ["alley-savings", "pursue-checking"],
            },
            ...(electric === undefined
              ? { estimatedExpenseIds: ["electric"] }
              : {}),
            holdingsNeeded: false,
            missingCardIds: ["pursue-rewards", "store-card"],
            missingHoldingIds: ["bonds", "us-stocks"],
          },
        },
      },
    ]),
  );
}
