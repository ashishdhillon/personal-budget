import { NextResponse } from "next/server";

import { listReconciliationExpenses } from "@/server/data/reconciliation-lists";
import { withIdentity } from "@/server/http/with-identity";

/** `GET /api/reconciliation-expenses` — the user's recurring reconciliation expenses. */
export const GET = withIdentity(async (uid) => {
  const expenses = await listReconciliationExpenses(uid);
  return NextResponse.json({ expenses });
});
