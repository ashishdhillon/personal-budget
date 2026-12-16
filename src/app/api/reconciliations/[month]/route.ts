import { NextResponse } from "next/server";

import { formatIsoTimestamp } from "@/lib/dates";
import { monthBounds } from "@/lib/reconciliation/ledger-month-figures";
import { reconciliationPatchSchema } from "@/lib/reconciliation/reconciliation-patch";
import { deriveMonth } from "@/server/data/derive-month";
import { patchReconciliation } from "@/server/data/reconciliations";
import { withIdentity } from "@/server/http/with-identity";

interface ReconciliationRouteContext {
  params: Promise<{ month: string }>;
}

function invalidMonth() {
  return NextResponse.json({ error: "month must be YYYY-MM" }, { status: 400 });
}

/**
 * `GET /api/reconciliations/YYYY-MM` — the month's stored inputs (`null` if
 * none have been entered) and the outcome derived from them with today's setup.
 */
export const GET = withIdentity<ReconciliationRouteContext>(
  async (uid, _request, { params }) => {
    const { month } = await params;
    const bounds = monthBounds(month);
    if (!bounds) {
      return invalidMonth();
    }
    const { inputs, outcome } = await deriveMonth(uid, month, bounds);
    return NextResponse.json({ outcome, reconciliation: inputs ?? null });
  },
);

/**
 * `PATCH /api/reconciliations/YYYY-MM` — writes the inputs named in the body,
 * `null` clearing one, and leaves the rest. Responds with the `updatedAt` it
 * stamped on the month.
 */
export const PATCH = withIdentity<ReconciliationRouteContext>(
  async (uid, request, { params }) => {
    const { month } = await params;
    if (!monthBounds(month)) {
      return invalidMonth();
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = reconciliationPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues }, { status: 400 });
    }

    const updatedAt = new Date();
    await patchReconciliation(uid, month, parsed.data, updatedAt);
    return NextResponse.json({ updatedAt: formatIsoTimestamp(updatedAt) });
  },
);
