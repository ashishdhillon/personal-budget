import { NextResponse } from "next/server";

import { monthBounds } from "@/lib/reconciliation/ledger-month-figures";
import { saveReconciliationSchema } from "@/lib/reconciliation/save-reconciliation";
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

/** `PUT /api/reconciliations/YYYY-MM` — saves or overwrites the month. */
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

    const parsed = saveReconciliationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues }, { status: 400 });
    }

    const reconciliation = await saveReconciliation(
      uid,
      month,
      parsed.data,
      new Date(),
    );
    return NextResponse.json({ reconciliation });
  },
);
