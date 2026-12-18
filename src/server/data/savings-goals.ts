import { getAdminDatabase } from "@/lib/firebase/admin";
import { readOrReport } from "@/lib/firebase/read-or-report";
import { parseCollection } from "@/lib/firebase/schema/parse-collection";
import {
  type BudgetLedgerSavingsGoal,
  firebaseToBudgetLedgerSavingsGoal,
  type FundedSavingsGoal,
} from "@/lib/firebase/schema/savings-goals";
import { withGoalFunding } from "@/lib/funded-savings-goals";
import { listTransactions } from "@/server/data/transactions";

/**
 * Server-side savings-goal reads over the Firebase Admin SDK — the shared layer
 * MCP tools (and, later, HTTP endpoints) call. Scoped to a `uid` derived once
 * from a verified identity, so a caller only ever reaches its own subtree.
 */

function ledgerGoalsRef(uid: string, ledgerId: string) {
  return getAdminDatabase().ref(
    `users/${uid}/budgetLedgerSavingsGoals/${ledgerId}`,
  );
}

export async function listSavingsGoals(
  uid: string,
  ledgerId: string,
): Promise<BudgetLedgerSavingsGoal[]> {
  const snapshot = await ledgerGoalsRef(uid, ledgerId).get();
  if (!snapshot.exists()) {
    return [];
  }
  return parseCollection(
    `budgetLedgerSavingsGoals/${ledgerId}`,
    snapshot.val(),
    (id, entry) => firebaseToBudgetLedgerSavingsGoal(id, ledgerId, entry),
  );
}

/** The goal, or `undefined` if there is none or it can't be read. */
export async function getSavingsGoal(
  uid: string,
  ledgerId: string,
  id: string,
): Promise<BudgetLedgerSavingsGoal | undefined> {
  const snapshot = await ledgerGoalsRef(uid, ledgerId).child(id).get();
  if (!snapshot.exists()) {
    return undefined;
  }
  return readOrReport(id, () =>
    firebaseToBudgetLedgerSavingsGoal(id, ledgerId, snapshot.val()),
  );
}

/**
 * A ledger's goals with their funding, derived from the ledger's
 * transactions (`withGoalFunding`), as the app shows them.
 */
export async function listFundedSavingsGoals(
  uid: string,
  ledgerId: string,
): Promise<FundedSavingsGoal[]> {
  const [goals, transactions] = await Promise.all([
    listSavingsGoals(uid, ledgerId),
    listTransactions(uid, ledgerId),
  ]);
  return withGoalFunding(goals, transactions);
}

/**
 * One goal with its funding. Its sibling goals share the ledger's deposits,
 * so the whole ledger is derived (`listFundedSavingsGoals`).
 */
export async function getFundedSavingsGoal(
  uid: string,
  ledgerId: string,
  id: string,
): Promise<FundedSavingsGoal | undefined> {
  const goals = await listFundedSavingsGoals(uid, ledgerId);
  return goals.find((goal) => goal.id === id);
}
