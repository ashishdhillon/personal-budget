import {
  get,
  getDatabase,
  push,
  ref,
  remove,
  set,
  update,
} from "firebase/database";

import { calendarDaySchema } from "@/lib/calendar-day";
import { getClientApp } from "@/lib/firebase/client";
import {
  type BudgetLedgerTransaction,
  budgetLedgerTransactionToFirebase,
  firebaseToBudgetLedgerTransaction,
  type NewBudgetLedgerTransaction,
} from "@/lib/firebase/schema/budget-ledger-transactions";
import { parseCollection } from "@/lib/firebase/schema/parse-collection";
import { orderKeyAtEndOfDay } from "@/lib/ledgers/transaction-order";

function db() {
  return getDatabase(getClientApp());
}

function transactionsRef(uid: string, ledgerId: string) {
  return ref(db(), `users/${uid}/budgetLedgerTransactions/${ledgerId}`);
}

function transactionRef(uid: string, ledgerId: string, id: string) {
  return ref(db(), `users/${uid}/budgetLedgerTransactions/${ledgerId}/${id}`);
}

export async function getTransactions(
  uid: string,
  ledgerId: string,
): Promise<BudgetLedgerTransaction[]> {
  const snapshot = await get(transactionsRef(uid, ledgerId));
  if (!snapshot.exists()) {
    return [];
  }
  return parseCollection(
    `budgetLedgerTransactions/${ledgerId}`,
    snapshot.val(),
    (id, entry) => firebaseToBudgetLedgerTransaction(id, ledgerId, entry),
  );
}

/** Saves the transaction after the rest of its day. */
export async function createTransaction(
  uid: string,
  ledgerId: string,
  data: NewBudgetLedgerTransaction,
): Promise<BudgetLedgerTransaction> {
  const existing = await getTransactions(uid, ledgerId);
  const newRef = push(transactionsRef(uid, ledgerId));
  if (!newRef.key) {
    throw new Error("Failed to generate transaction key");
  }
  const transaction = {
    ...data,
    createdAt: new Date(),
    order: orderKeyAtEndOfDay(existing, data.date),
  };
  await set(newRef, budgetLedgerTransactionToFirebase(transaction));
  return { id: newRef.key, ledgerId, ...transaction };
}

/**
 * Saves the edited fields. A transaction moved to another day also gets an
 * order key after the rest of that day; one that keeps its day keeps its key.
 * Throws when the transaction no longer exists, rather than writing a partial
 * record.
 */
export async function updateTransaction(
  uid: string,
  ledgerId: string,
  id: string,
  data: Pick<
    BudgetLedgerTransaction,
    "date" | "amount" | "description" | "notes"
  >,
): Promise<void> {
  const date = calendarDaySchema.parse(data.date);
  const existing = await getTransactions(uid, ledgerId);
  const current = existing.find((tx) => tx.id === id);
  if (!current) {
    throw new Error(`Transaction ${id} not found`);
  }
  await update(transactionRef(uid, ledgerId, id), {
    date,
    amount: data.amount,
    description: data.description,
    ...(current.date === date
      ? {}
      : { order: orderKeyAtEndOfDay(existing, date, id) }),
    // Left alone when not given; a blank value removes the notes.
    ...(data.notes !== undefined
      ? { notes: data.notes.trim() === "" ? null : data.notes.trim() }
      : {}),
  });
}

export async function deleteTransaction(
  uid: string,
  ledgerId: string,
  id: string,
): Promise<void> {
  await remove(transactionRef(uid, ledgerId, id));
}
