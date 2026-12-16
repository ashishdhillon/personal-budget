import {
  calculateLedgerMonthFigures,
  type LedgerMonthFigures,
  type MonthBounds,
} from "@/lib/reconciliation/ledger-month-figures";
import { listLedgerRecords } from "@/server/data/ledgers";
import { listAllTransactions } from "@/server/data/transactions";

/**
 * Every ledger's cash and investment portions at the end of a month, plus that
 * month's investment target, from one read of the ledgers and one of all their
 * transactions. Shared by the HTTP endpoint (UI) and, later, MCP tools.
 * Reads ledger records with `listLedgerRecords`, never `listLedgers`, so
 * derived ledger fields can never add a second transactions read.
 */
export async function listLedgerMonthFigures(
  uid: string,
  bounds: MonthBounds,
): Promise<LedgerMonthFigures[]> {
  const [ledgers, transactions] = await Promise.all([
    listLedgerRecords(uid),
    listAllTransactions(uid),
  ]);
  return ledgers.map((ledger) =>
    calculateLedgerMonthFigures({
      bounds,
      ledger,
      transactions: transactions.filter((tx) => tx.ledgerId === ledger.id),
    }),
  );
}
