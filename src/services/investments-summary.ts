import type { InvestmentsSummaryData } from "@/lib/reconciliation/investments-summary";
import { fetchApi } from "@/services/api-fetch";

/**
 * Client access to the Investments page's figures through `/api/investments`.
 * The user is derived server-side from the session cookie. `month` is
 * `YYYY-MM`; a transaction falls in it by its calendar day.
 */
export async function getInvestmentsSummary(
  month: string,
): Promise<InvestmentsSummaryData> {
  const response = await fetchApi(
    `/api/investments?month=${encodeURIComponent(month)}`,
  );
  if (!response.ok) {
    throw new Error(`Investments request failed: ${String(response.status)}`);
  }
  const { accounts, holdingSnapshot, ledgerFigures, posture, summary } =
    (await response.json()) as InvestmentsSummaryData;
  return { accounts, holdingSnapshot, ledgerFigures, posture, summary };
}
