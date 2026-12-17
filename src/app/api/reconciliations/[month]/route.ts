import { NextResponse } from "next/server";

import { formatIsoTimestamp, hasIsoMonthEndedEverywhere } from "@/lib/dates";
import { monthBounds } from "@/lib/reconciliation/ledger-month-figures";
import { reconciliationPatchSchema } from "@/lib/reconciliation/reconciliation-patch";
import { closeEndedMonths } from "@/server/data/close-months";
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
 * none have been entered), with its `closed` snapshot once it has closed, and
 * its outcome: derived with today's setup while the month is open, as it
 * closed after. Closes every month that has ended first. `hasEnded` says
 * whether the month has ended by the server's clock, so a client can tell a
 * month still open from one that ended but couldn't be closed.
 */
export const GET = withIdentity<ReconciliationRouteContext>(
  async (uid, _request, { params }) => {
    const { month } = await params;
    const bounds = monthBounds(month);
    if (!bounds) {
      return invalidMonth();
    }
    const now = new Date();
    const { inputs, outcome } = await deriveMonth(uid, month, bounds, now);
    return NextResponse.json({
      hasEnded: hasIsoMonthEndedEverywhere(month, now),
      outcome,
      reconciliation: inputs ?? null,
    });
  },
);

/**
 * `PATCH /api/reconciliations/YYYY-MM` — writes the inputs named in the body,
 * `null` clearing one, and leaves the rest. Responds with the `updatedAt` it
 * stamped on the month. A month that has ended in every timezone is fixed
 * history: it is closed if it has inputs, and the write is refused with 409.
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
    if (hasIsoMonthEndedEverywhere(month, updatedAt)) {
      await closeEndedMonths(uid, updatedAt);
      return NextResponse.json({ error: "closed" }, { status: 409 });
    }
    await patchReconciliation(uid, month, parsed.data, updatedAt);
    return NextResponse.json({ updatedAt: formatIsoTimestamp(updatedAt) });
  },
);
