import type { CalendarDay } from "@/lib/dates";
import { getAdminDatabase } from "@/lib/firebase/admin";
import {
  type BudgetLedger,
  budgetLedgerSettingsToFirebase,
  budgetLedgerToFirebase,
  type FirebaseBudgetLedger,
  type FirebaseBudgetLedgerSettings,
  firebaseToBudgetLedger,
} from "@/lib/firebase/schema/budget-ledgers";
import { parseCollection } from "@/lib/firebase/schema/parse-collection";
import {
  latestActivityByLedger,
  type LedgerActivity,
} from "@/lib/ledgers/activity";
import { cashCapChangeDay, withCashCapRecorded } from "@/lib/ledgers/cash-cap";
import type { UpdateLedgerBody } from "@/lib/ledgers/schema";
import { calculateLedgerBalance } from "@/lib/reconciliation/ledger-balance";
import type { CreateLedgerInput } from "@/lib/types";
import {
  isGoalDeleted,
  isGoalOpen,
} from "@/lib/firebase/schema/savings-goals";
import { listAllSavingsGoals } from "@/server/data/savings-goals";
import {
  listAllTransactions,
  listTransactions,
} from "@/server/data/transactions";

/**
 * Server-side ledger data access over the Firebase Admin SDK — the single layer
 * shared by the HTTP endpoints (UI) and the MCP tools (agents). Every function
 * is scoped to a `uid` derived once from a verified identity, so a caller can
 * only ever reach its own `users/${uid}/...` subtree. Future incremental
 * read-time schema migrations belong here, behind the `firebaseTo*` converters.
 */

function userRef(uid: string) {
  return getAdminDatabase().ref(`users/${uid}`);
}

/**
 * The stored ledger records alone, from one read of `budgetLedgers`. Callers
 * that also need transactions read them once themselves and combine the two,
 * so the transactions subtree is never read twice per request.
 */
export async function listLedgerRecords(uid: string): Promise<BudgetLedger[]> {
  const snapshot = await userRef(uid).child("budgetLedgers").get();
  if (!snapshot.exists()) {
    return [];
  }
  const data = snapshot.val() as Record<string, unknown>;
  return parseCollection(data, firebaseToBudgetLedger);
}

export interface LedgerSummary extends BudgetLedger {
  cashBalance: number;
  investmentBalance: number;
  /** The ledger's most recent transaction; absent when it has none. */
  lastActivity?: LedgerActivity;
  /** Count of open, non-deleted savings goals for this ledger; absent when none. */
  goalsCount?: number;
}

/**
 * The user's ledgers, for listing, each with fields derived from its
 * transactions. Reads the ledger records and the transactions subtree once.
 */
export async function listLedgers(uid: string): Promise<LedgerSummary[]> {
  const [ledgers, transactions, goals] = await Promise.all([
    listLedgerRecords(uid),
    listAllTransactions(uid),
    listAllSavingsGoals(uid),
  ]);
  const activity = latestActivityByLedger(transactions);
  const transactionsByLedger = Map.groupBy(transactions, (tx) => tx.ledgerId);
  const openGoalsByLedger = new Map<string, number>();
  for (const goal of goals) {
    if (!isGoalDeleted(goal) && isGoalOpen(goal)) {
      openGoalsByLedger.set(
        goal.ledgerId,
        (openGoalsByLedger.get(goal.ledgerId) ?? 0) + 1,
      );
    }
  }
  return ledgers.map((ledger) => {
    const { cashBalance, investmentBalance } = calculateLedgerBalance({
      ledger,
      transactions: transactionsByLedger.get(ledger.id) ?? [],
    });
    const lastActivity = activity[ledger.id];
    const goalsCount = openGoalsByLedger.get(ledger.id) ?? 0;
    return {
      ...ledger,
      cashBalance,
      investmentBalance,
      ...(lastActivity && { lastActivity }),
      ...(goalsCount > 0 && { goalsCount }),
    };
  });
}

export async function getLedger(
  uid: string,
  id: string,
): Promise<BudgetLedger | undefined> {
  const snapshot = await userRef(uid).child(`budgetLedgers/${id}`).get();
  if (!snapshot.exists()) {
    return undefined;
  }
  return firebaseToBudgetLedger(id, snapshot.val() as FirebaseBudgetLedger);
}

export interface LedgerBalance {
  id: string;
  name: string;
  cashCap: number | undefined;
  cashBalance: number;
  investmentBalance: number;
}

export async function getLedgerBalance(
  uid: string,
  id: string,
): Promise<LedgerBalance | undefined> {
  const ledger = await getLedger(uid, id);
  if (!ledger) {
    return undefined;
  }
  const transactions = await listTransactions(uid, id);
  const { cashBalance, investmentBalance } = calculateLedgerBalance({
    ledger,
    transactions,
  });
  return {
    id: ledger.id,
    name: ledger.name,
    cashCap: ledger.cashCap,
    cashBalance,
    investmentBalance,
  };
}

export async function createLedger(
  uid: string,
  input: CreateLedgerInput,
): Promise<BudgetLedger> {
  const newRef = userRef(uid).child("budgetLedgers").push();
  if (!newRef.key) {
    throw new Error("Failed to generate ledger key");
  }
  await newRef.set(
    budgetLedgerToFirebase({ name: input.name, cashCap: input.cashCap }),
  );
  return { id: newRef.key, name: input.name, cashCap: input.cashCap };
}

export async function updateLedger(
  uid: string,
  id: string,
  input: UpdateLedgerBody,
): Promise<void> {
  const updates: Partial<FirebaseBudgetLedger> &
    Record<`priorSettings/${CalendarDay}`, FirebaseBudgetLedgerSettings> = {};
  if (input.name !== undefined) {
    updates.name = input.name;
  }
  if (input.cashCap !== undefined) {
    if (input.changedOn === undefined) {
      throw new Error("changedOn is required when changing the cash cap");
    }
    updates.cashCap = input.cashCap ?? null;
    // Record the cap in force before the change under its day, so the days
    // before it keep settling with that cap. Only that day's entry is
    // written, so the rest of the history is never rewritten.
    const before = await getLedger(uid, id);
    if (before) {
      const day = cashCapChangeDay(before, input.changedOn);
      const recorded = withCashCapRecorded(
        before,
        { ...before, cashCap: input.cashCap ?? undefined },
        day,
      ).priorSettings?.[day];
      if (recorded) {
        updates[`priorSettings/${day}`] =
          budgetLedgerSettingsToFirebase(recorded);
      }
    }
  }
  await userRef(uid).child(`budgetLedgers/${id}`).update(updates);
}

export async function deleteLedger(uid: string, id: string): Promise<void> {
  await userRef(uid).update({
    [`budgetLedgers/${id}`]: null,
    [`budgetLedgerTransactions/${id}`]: null,
    [`budgetLedgerSavingsGoals/${id}`]: null,
  });
}
