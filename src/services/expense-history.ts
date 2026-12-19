import type { ExpenseHistory } from "@/lib/reconciliation/expense-history";
import { fetchApi } from "@/services/api-fetch";

/**
 * What an expense cost in each of the 12 months ending with `lastMonth`
 * (`YYYY-MM`), through `/api/reconciliation-expenses/{id}/history`. The user is
 * derived server-side from the session cookie.
 */
export async function getExpenseHistory(
  expenseId: string,
  lastMonth: string,
): Promise<ExpenseHistory> {
  const response = await fetchApi(
    `/api/reconciliation-expenses/${encodeURIComponent(expenseId)}/history?month=${encodeURIComponent(lastMonth)}`,
  );
  if (!response.ok) {
    throw new Error(
      `Expense history request failed: ${String(response.status)}`,
    );
  }
  return (await response.json()) as ExpenseHistory;
}
