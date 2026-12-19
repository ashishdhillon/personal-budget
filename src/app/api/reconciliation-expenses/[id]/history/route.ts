import { NextResponse } from "next/server";

import { isIsoMonth } from "@/lib/dates";
import { readExpenseHistory } from "@/server/data/expense-history";
import { withIdentity } from "@/server/http/with-identity";

interface ExpenseHistoryRouteContext {
  params: Promise<{ id: string }>;
}

/**
 * `GET /api/reconciliation-expenses/{id}/history?month=YYYY-MM` — what the
 * expense cost in each of the 12 months ending with `month`, from their
 * reconciliations, newest first (`readExpenseHistory`).
 */
export const GET = withIdentity<ExpenseHistoryRouteContext>(
  async (uid, request, { params }) => {
    const { id } = await params;
    const month = request.nextUrl.searchParams.get("month") ?? "";
    if (!isIsoMonth(month)) {
      return NextResponse.json(
        { error: "month must be YYYY-MM" },
        { status: 400 },
      );
    }
    const read = await readExpenseHistory(uid, id, month, new Date());
    return read
      ? NextResponse.json(read)
      : NextResponse.json({ error: "Expense not found" }, { status: 404 });
  },
);
