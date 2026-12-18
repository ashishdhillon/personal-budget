import { hasIsoMonthEndedEverywhere } from "@/lib/dates";
import type { Reconciliation } from "@/lib/firebase/schema/reconciliations";
import { MAX_NAMED_KEYS } from "@/lib/firebase/unreadable-records";
import { buildClosedMonth } from "@/lib/reconciliation/closed-month";
import { monthBounds } from "@/lib/reconciliation/ledger-month-figures";
import { storedEntries } from "@/lib/reconciliation/stored-entries";
import { deriveLiveMonth } from "@/server/data/live-month";
import {
  listOpenMonths,
  writeClosedMonth,
} from "@/server/data/reconciliations";
import { findUnreadableRecords } from "@/server/unreadable-records-scope";

/**
 * Keeps every month that has ended in every timezone by `now` as fixed
 * history: each one with inputs and no `closed` snapshot yet is worked out
 * with today's setup and its snapshot written once (`writeClosedMonth`). Run
 * on every server read of a month, and on a write to a month that has ended
 * before it is refused, so a month closes the first time the app is used
 * after it ends. A month with no inputs is left alone:
 * there is nothing to keep. A month also stays open while any record its
 * figures come from can't be read: its snapshot is never recomputed, so it
 * would keep the wrong figures for good. A later read closes it once they can.
 */
export async function closeEndedMonths(uid: string, now: Date): Promise<void> {
  // Closing must never fail the read or write it runs before: one that can't
  // list the months, or one month that can't close, is logged and skipped.
  let open: Reconciliation[];
  try {
    open = await listOpenMonths(uid);
  } catch (error) {
    console.error(`Couldn't list the months to close: ${String(error)}`);
    return;
  }
  const closes = await Promise.allSettled(
    open
      .filter(({ month }) => hasIsoMonthEndedEverywhere(month, now))
      .map((stored) => closeMonth(uid, stored, now)),
  );
  for (const close of closes) {
    if (close.status === "rejected") {
      console.error(`Couldn't close a month: ${String(close.reason)}`);
    }
  }
}

async function closeMonth(
  uid: string,
  stored: Reconciliation,
  now: Date,
): Promise<void> {
  const bounds = monthBounds(stored.month);
  if (!bounds) return;
  const { keys: unreadable, result: live } = await findUnreadableRecords(
    uid,
    () => deriveLiveMonth(uid, stored.month, bounds),
  );
  if (unreadable.size > 0) {
    throw new Error(
      `${stored.month} stays open: it would leave out ${String(unreadable.size)} record(s) that can't be read: ${[...unreadable].slice(0, MAX_NAMED_KEYS).join(", ")}`,
    );
  }
  await writeClosedMonth(
    uid,
    stored.month,
    buildClosedMonth(
      {
        ...live.setup,
        entries: storedEntries(stored),
        holdings: live.holdings,
        outcome: live.outcome,
        posture: live.posture,
      },
      now,
    ),
  );
}
