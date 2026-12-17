import type { LedgerMonthFigures } from "@/lib/reconciliation/ledger-month-figures";
import { fetchApi } from "@/services/api-fetch";

/**
 * Client access to per-ledger monthly figures through `/api/ledger-figures`.
 * The user is derived server-side from the session cookie. `month` is
 * `YYYY-MM`; a transaction falls in it by its calendar day.
 */
export async function getLedgerMonthFigures(
  month: string,
): Promise<LedgerMonthFigures[]> {
  const response = await fetchApi(
    `/api/ledger-figures?month=${encodeURIComponent(month)}`,
  );
  if (!response.ok) {
    throw new Error(
      `Ledger figures request failed: ${String(response.status)}`,
    );
  }
  const { ledgers } = (await response.json()) as {
    ledgers: LedgerMonthFigures[];
  };
  return ledgers;
}
