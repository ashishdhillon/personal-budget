import { NextResponse } from "next/server";

import { listReconciliationAccounts } from "@/server/data/reconciliation-lists";
import { withIdentity } from "@/server/http/with-identity";

/** `GET /api/reconciliation-accounts` — the user's reconciliation accounts. */
export const GET = withIdentity(async (uid) => {
  const accounts = await listReconciliationAccounts(uid);
  return NextResponse.json({ accounts });
});
