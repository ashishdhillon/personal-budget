import { NextResponse } from "next/server";

import { parseIsoTimestamp } from "@/lib/dates";
import { monthBounds } from "@/lib/reconciliation/ledger-month-figures";
import { saveReconciliationRequestSchema } from "@/lib/reconciliation/save-reconciliation";
import {
  getReconciliation,
  saveReconciliation,
} from "@/server/data/reconciliations";
import { withIdentity } from "@/server/http/with-identity";

interface ReconciliationRouteContext {
  params: Promise<{ month: string }>;
}

function invalidMonth() {
  return NextResponse.json({ error: "month must be YYYY-MM" }, { status: 400 });
}

/** `GET /api/reconciliations/YYYY-MM` — the month's saved reconciliation. */
export const GET = withIdentity<ReconciliationRouteContext>(
  async (uid, _request, { params }) => {
    const { month } = await params;
    if (!monthBounds(month)) {
      return invalidMonth();
    }
    const reconciliation = await getReconciliation(uid, month);
    if (!reconciliation) {
      return NextResponse.json(
        { error: "Reconciliation not found" },
        { status: 404 },
      );
    }
    return NextResponse.json({ reconciliation });
  },
);

/**
 * `PUT /api/reconciliations/YYYY-MM` — saves or overwrites the month. Responds
 * 409 if it was saved again since the copy named by `replacesSavedAt`.
 */
export const PUT = withIdentity<ReconciliationRouteContext>(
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

    const parsed = saveReconciliationRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues }, { status: 400 });
    }

    const { replacesSavedAt, ...input } = parsed.data;
    const reconciliation = await saveReconciliation(uid, month, input, {
      replacesSavedAt:
        replacesSavedAt === null
          ? undefined
          : parseIsoTimestamp(replacesSavedAt),
      savedAt: new Date(),
    });
    if (!reconciliation) {
      return NextResponse.json(
        { error: "Reconciliation was saved again since it was loaded" },
        { status: 409 },
      );
    }
    return NextResponse.json({ reconciliation });
  },
);
