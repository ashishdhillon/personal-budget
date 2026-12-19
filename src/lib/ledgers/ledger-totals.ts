import { balanceCents } from "@/lib/reconciliation/ledger-balance";
import type { Ledger } from "@/lib/types";

/** What every ledger holds together, cash and invested, to the cent. */
export function totalLedgerBalance(
  ledgers: Pick<Ledger, "cashBalance" | "investmentBalance">[],
): number {
  return balanceCents(
    ledgers.reduce(
      (sum, ledger) => sum + ledger.cashBalance + ledger.investmentBalance,
      0,
    ),
  );
}
