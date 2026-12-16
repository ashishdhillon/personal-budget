import { NextResponse } from "next/server";

import { monthBounds } from "@/lib/reconciliation/ledger-month-figures";
import { getInvestmentsSummary } from "@/server/data/investments-summary";
import { withIdentity } from "@/server/http/with-identity";

/** `GET /api/investments?month=YYYY-MM` — the Investments page's figures. */
export const GET = withIdentity(async (uid, request) => {
  const month = request.nextUrl.searchParams.get("month") ?? "";
  const bounds = monthBounds(month);
  if (!bounds) {
    return NextResponse.json(
      { error: "month must be YYYY-MM" },
      { status: 400 },
    );
  }
  const data = await getInvestmentsSummary(uid, month, bounds);
  return NextResponse.json({ month, ...data });
});
