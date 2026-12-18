import { spawnSync } from "node:child_process";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { firebaseToBudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";
import { firebaseToBudgetLedger } from "@/lib/firebase/schema/budget-ledgers";
import {
  firebaseToInvestmentAccount,
  Posture,
} from "@/lib/firebase/schema/investments";
import { firebaseToBudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import { withGoalFunding } from "@/lib/funded-savings-goals";
import { calculateLedgerBalance } from "@/lib/reconciliation/ledger-balance";

// The seed script is plain JS run as a subprocess (matching the repo's other
// script specs). Its pure output is inspected via the `--dump-profiles` flag,
// and its production guard is exercised by running it with different env.
const SCRIPT_PATH = join(process.cwd(), "scripts", "seed-staging.mjs");

// Env with the seed-relevant vars stripped, so a developer's real credentials
// never leak into these tests (the guard/password checks run before any Firebase
// call, so no test ever touches the network).
function cleanEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  delete env["FIREBASE_PROJECT_ID"];
  delete env["STAGING_TEST_PASSWORD"];
  return env;
}

function run(args: string[], env: NodeJS.ProcessEnv) {
  return spawnSync("node", [SCRIPT_PATH, ...args], { env, encoding: "utf8" });
}

// Firebase-shaped profile types (mirror docs/database-schema.md) for typed
// assertions against the dumped JSON.
interface Ledger {
  name: string;
  cashCap?: number;
  priorSettings?: Record<string, { cashCap: number | false }>;
}
interface Transaction {
  type: string;
  date: string;
  amount: number;
  description: string;
}
interface Goal {
  name: string;
  targetAmount: number;
  createdAt?: string;
  priority: number;
}
interface Annuity {
  name: string;
  monthlyAmount: number;
  startDate: string;
}
interface ReconciliationAccount {
  tier: string;
  targetFloat: number;
}
interface ReconciliationExpense {
  cardId?: string;
  isFixed?: boolean;
  type: string;
  typicalAmount: number;
}
interface ProfileSubtree {
  budgetLedgers?: Record<string, Ledger>;
  budgetLedgerTransactions?: Record<string, Record<string, Transaction>>;
  budgetLedgerSavingsGoals?: Record<string, Record<string, Goal>>;
  annuities?: Record<string, Annuity>;
  reconciliationAccounts?: Record<string, ReconciliationAccount>;
  creditCards?: Record<string, { name: string }>;
  reconciliationExpenses?: Record<string, ReconciliationExpense>;
  investmentAccounts?: Record<string, unknown>;
  settings?: { reconciliationPosture?: string };
}
type Profiles = Record<"new" | "active" | "edge", ProfileSubtree>;

function dumpProfiles(): Profiles {
  const result = run(["--dump-profiles"], cleanEnv());
  expect(result.status).toBe(0);
  return JSON.parse(result.stdout) as Profiles;
}

describe("seed-staging — refuses to run against non-staging projects", () => {
  it("aborts when FIREBASE_PROJECT_ID is not a staging project", () => {
    const result = run([], {
      ...cleanEnv(),
      FIREBASE_PROJECT_ID: "personal-budget-prod",
    });
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("staging");
  });

  it("aborts when FIREBASE_PROJECT_ID is unset", () => {
    const result = run([], cleanEnv());
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("staging");
  });

  it("does not require STAGING_TEST_PASSWORD (harness mints via the admin SDK)", () => {
    const result = run([], {
      ...cleanEnv(),
      FIREBASE_PROJECT_ID: "personal-budget-staging-a99af",
    });
    // With no password set the script proceeds past the (now-optional) password
    // step — it fails later on the absent admin credentials, not on the password.
    expect(result.stderr).not.toContain("STAGING_TEST_PASSWORD");
  });
});

describe("seed-staging — profiles cover empty, rich, and edge-case accounts", () => {
  it("gives the new-user account an empty profile", () => {
    expect(Object.keys(dumpProfiles().new)).toHaveLength(0);
  });

  it("gives the active account ledgers, transactions, goals, and annuities", () => {
    const active = dumpProfiles().active;
    expect(Object.keys(active.budgetLedgers ?? {}).length).toBeGreaterThan(0);
    expect(
      Object.keys(active.budgetLedgerTransactions ?? {}).length,
    ).toBeGreaterThan(0);
    expect(
      Object.keys(active.budgetLedgerSavingsGoals ?? {}).length,
    ).toBeGreaterThan(0);
    expect(Object.keys(active.annuities ?? {}).length).toBeGreaterThan(0);
  });

  it("gives the edge account a fully-funded goal and a cash-capped ledger", () => {
    const edge = dumpProfiles().edge;
    const goals = Object.entries(edge.budgetLedgerSavingsGoals ?? {}).flatMap(
      ([ledgerId, byGoal]) =>
        Object.entries(byGoal).map(([id, goal]) =>
          firebaseToBudgetLedgerSavingsGoal(id, ledgerId, goal),
        ),
    );
    const transactions = Object.entries(
      edge.budgetLedgerTransactions ?? {},
    ).flatMap(([ledgerId, byTx]) =>
      Object.entries(byTx).map(([id, tx]) =>
        firebaseToBudgetLedgerTransaction(id, ledgerId, tx),
      ),
    );
    expect(
      withGoalFunding(goals, transactions).some(
        (g) => g.fundedAmount === g.targetAmount,
      ),
    ).toBe(true);
    const ledgers = Object.values(edge.budgetLedgers ?? {});
    expect(ledgers.some((l) => typeof l.cashCap === "number")).toBe(true);
  });
});

describe("seed-staging — data matches the Firebase schema", () => {
  it("shapes ledgers, transactions, goals, annuities, and reconciliation records per schema", () => {
    const profiles = dumpProfiles();
    for (const profile of [profiles.active, profiles.edge]) {
      for (const ledger of Object.values(profile.budgetLedgers ?? {})) {
        expect(typeof ledger.name).toBe("string");
      }
      for (const byTx of Object.values(
        profile.budgetLedgerTransactions ?? {},
      )) {
        for (const tx of Object.values(byTx)) {
          expect(["deposit", "expense"]).toContain(tx.type);
          expect(typeof tx.amount).toBe("number");
        }
      }
      for (const byGoal of Object.values(
        profile.budgetLedgerSavingsGoals ?? {},
      )) {
        for (const goal of Object.values(byGoal)) {
          expect(typeof goal.targetAmount).toBe("number");
          expect(goal).not.toHaveProperty("fundedAmount");
          expect(typeof goal.priority).toBe("number");
        }
      }
      for (const annuity of Object.values(profile.annuities ?? {})) {
        expect(typeof annuity.monthlyAmount).toBe("number");
        expect(typeof annuity.startDate).toBe("string");
      }
      for (const account of Object.values(
        profile.reconciliationAccounts ?? {},
      )) {
        expect(["short-term", "reserve", "long-term"]).toContain(account.tier);
      }
      for (const expense of Object.values(
        profile.reconciliationExpenses ?? {},
      )) {
        expect([
          "statement-balance",
          "running-balance",
          "not-set-aside",
        ]).toContain(expense.type);
      }
    }
  });

  it("seeds the active account with an expense of each type", () => {
    const types = Object.values(
      dumpProfiles().active.reconciliationExpenses ?? {},
    ).map((expense) => expense.type);
    expect(new Set(types)).toEqual(
      new Set(["not-set-aside", "running-balance", "statement-balance"]),
    );
  });

  it("charges a seeded expense to a seeded credit card", () => {
    const { creditCards, reconciliationExpenses } = dumpProfiles().active;
    const cardIds = Object.values(reconciliationExpenses ?? {}).flatMap(
      (expense) => expense.cardId ?? [],
    );
    expect(cardIds.map((id) => creditCards?.[id]?.name)).toEqual([
      "Pursue Rewards Card",
    ]);
  });

  it("seeds one expense that is the same every month", () => {
    const expenses = Object.values(
      dumpProfiles().active.reconciliationExpenses ?? {},
    );
    expect(expenses.filter(({ isFixed }) => isFixed === true)).toHaveLength(1);
  });

  it("seeds the active account's investment accounts per schema", () => {
    const accounts = dumpProfiles().active.investmentAccounts ?? {};
    const parsed = Object.entries(accounts).map(([id, entry]) =>
      firebaseToInvestmentAccount(id, entry),
    );
    expect(parsed.length).toBeGreaterThan(0);
  });

  it("dates every transaction as a calendar day the app reads", () => {
    const profiles = dumpProfiles();
    const parse = () =>
      [profiles.active, profiles.edge].flatMap((profile) =>
        Object.entries(profile.budgetLedgerTransactions ?? {}).flatMap(
          ([ledgerId, byTx]) =>
            Object.entries(byTx).map(([id, tx]) =>
              firebaseToBudgetLedgerTransaction(id, ledgerId, tx),
            ),
        ),
      );
    expect(parse).not.toThrow();
  });

  it("dates a deposit in the current local month for the Investments page", () => {
    const now = new Date();
    const month = `${String(now.getFullYear())}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const dates = Object.values(
      dumpProfiles().active.budgetLedgerTransactions ?? {},
    ).flatMap((byTx) => Object.values(byTx).map((tx) => tx.date));
    expect(dates.some((date) => date.startsWith(month))).toBe(true);
  });

  it("seeds a ledger whose earlier days settle with a replaced cash cap", () => {
    const profile = dumpProfiles().active;
    const ledger = firebaseToBudgetLedger(
      "car-maintenance",
      profile.budgetLedgers?.["car-maintenance"],
    );
    const transactions = Object.entries(
      profile.budgetLedgerTransactions?.["car-maintenance"] ?? {},
    ).map(([id, tx]) =>
      firebaseToBudgetLedgerTransaction(id, "car-maintenance", tx),
    );
    expect(calculateLedgerBalance({ ledger, transactions })).toEqual({
      cashBalance: 70,
      investmentBalance: 50,
    });
  });

  it("seeds the active account's posture as a known value", () => {
    expect(Object.values(Posture)).toContain(
      dumpProfiles().active.settings?.reconciliationPosture,
    );
  });

  it("is deterministic so re-running upserts identical nodes (no duplicates)", () => {
    expect(dumpProfiles()).toEqual(dumpProfiles());
  });
});
