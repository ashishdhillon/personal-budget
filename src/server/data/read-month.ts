import { hasIsoMonthEndedEverywhere } from "@/lib/dates";
import type { Posture } from "@/lib/firebase/schema/investments";
import type { Reconciliation } from "@/lib/firebase/schema/reconciliations";
import { monthBounds } from "@/lib/reconciliation/ledger-month-figures";
import type { ReconciliationOutcome } from "@/lib/reconciliation/reconciliation-types";
import { deriveMonth } from "@/server/data/derive-month";

/** A month's reconciliation as the app reads it, for the UI and MCP alike. */
export interface ReconciliationMonthRead {
  /** The month has ended everywhere by the server's clock. */
  hasEnded: boolean;
  /**
   * Worked out with today's setup while the month is open, as it closed after.
   * Absent for a month that has ended without a readable snapshot (nothing was
   * entered, it couldn't close, or its snapshot can't be read): /reconcile
   * shows no outcome then, since only a recomputation from today's setup
   * would be left.
   */
  outcome?: ReconciliationOutcome;
  /**
   * The posture the outcome is worked out under: today's, or the one it
   * closed with. Absent with the outcome.
   */
  posture?: Posture;
  /**
   * The month's stored inputs, with its `closed` snapshot once it has closed.
   * `null` on the wire when nothing has been entered.
   */
  reconciliation: Reconciliation | null;
}

/**
 * Reads a `YYYY-MM` month through `deriveMonth`, which first closes every
 * month that has ended by `now`. Returns `undefined` for a malformed month.
 * `GET /api/reconciliations/YYYY-MM` and the `get_reconciliation` MCP tool
 * both answer with this, so the two can't drift apart.
 */
export async function readReconciliationMonth(
  uid: string,
  month: string,
  now: Date,
): Promise<ReconciliationMonthRead | undefined> {
  const bounds = monthBounds(month);
  if (!bounds) return undefined;
  const { inputs, outcome, posture } = await deriveMonth(
    uid,
    month,
    bounds,
    now,
  );
  const hasEnded = hasIsoMonthEndedEverywhere(month, now);
  return {
    hasEnded,
    // /reconcile shows no outcome for an ended month without a snapshot.
    // `/api/investments` keeps `deriveMonth`'s live recomputation for such a
    // month, for its holding balances and recommendation.
    ...(hasEnded && inputs?.closed === undefined ? {} : { outcome, posture }),
    reconciliation: inputs ?? null,
  };
}
