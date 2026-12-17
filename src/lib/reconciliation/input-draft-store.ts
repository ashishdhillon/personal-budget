import {
  type Draft,
  type DraftState,
  type InputDraftSnapshot,
  mapDrafts,
  type SendPatch,
} from "@/lib/reconciliation/input-drafts";
import {
  type InputFieldKey,
  type InputValues,
  toPatch,
} from "@/lib/reconciliation/input-fields";
import { MonthClosedError } from "@/lib/reconciliation/month-closed-error";

/** How long typing must pause before the month's edits are sent. */
export const SAVE_DEBOUNCE_MS = 800;

/** How long a field shows that its edit was saved. */
export const SAVED_MARK_MS = 2000;

/**
 * The edits made on /reconcile that the month's stored inputs don't show yet.
 * Each edit is held as a draft over the stored value and sent after typing
 * pauses, or at once on `flush` (blur, month change, page hide). One request
 * carries every waiting field of a month. A draft stays shown until the stored
 * inputs catch up with it (`settle`), so nothing flickers back to the old
 * value, and a newer edit of the same field always wins over a late response.
 */
export class InputDraftStore {
  private snapshot: InputDraftSnapshot = {
    drafts: {},
    justSaved: {},
    refusedMonths: new Set(),
    savedMonths: new Set(),
  };
  private readonly listeners = new Set<() => void>();
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly markTimers = new Set<ReturnType<typeof setTimeout>>();
  // Months with a request out. A month sends one request at a time, so its
  // writes are stored in the order they were made.
  private readonly sending = new Set<string>();
  private edits = 0;

  constructor(
    private readonly send: SendPatch,
    private readonly debounceMs = SAVE_DEBOUNCE_MS,
  ) {}

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): InputDraftSnapshot => this.snapshot;

  /** Records an edit of one field and sends it once typing pauses. */
  edit(month: string, key: InputFieldKey, value: number | undefined): void {
    // An amount too large to store would be sent as `null` and clear the field.
    if (value !== undefined && !Number.isFinite(value)) return;
    this.edits += 1;
    this.setDrafts(month, {
      ...this.snapshot.drafts[month],
      [key]: { edit: this.edits, status: "pending", value },
    });
    this.clearTimer(month);
    this.timers.set(
      month,
      setTimeout(() => {
        this.flush(month);
      }, this.debounceMs),
    );
  }

  /** Sends the waiting edits of `month`, or of every month, now. */
  flush(month?: string, { keepalive = false } = {}): void {
    const months =
      month === undefined ? Object.keys(this.snapshot.drafts) : [month];
    for (const m of months) {
      this.clearTimer(m);
      this.sendWaiting(m, keepalive);
    }
  }

  /** Sends the failed edits of `month`, or of every month, again. */
  retry(only?: string): void {
    for (const [month, drafts] of Object.entries(this.snapshot.drafts)) {
      if (only !== undefined && month !== only) continue;
      if (!Object.values(drafts).some((d) => d.status === "failed")) continue;
      this.setDrafts(
        month,
        mapDrafts(drafts, (draft) =>
          draft.status === "failed" ? { ...draft, status: "pending" } : draft,
        ),
      );
      this.flush(month);
    }
  }

  /**
   * Drops the month's stored drafts that the stored inputs, last written at
   * `updatedAt`, now show.
   */
  settle(month: string, updatedAt: Date | undefined): void {
    const drafts = this.snapshot.drafts[month];
    if (drafts === undefined || updatedAt === undefined) return;
    const caughtUp = new Map(
      Object.entries(drafts)
        .filter(
          ([, draft]) =>
            draft.status === "stored" &&
            draft.storedAt.getTime() <= updatedAt.getTime(),
        )
        .map(([key, draft]) => [key, draft.edit]),
    );
    if (caughtUp.size === 0) return;
    this.setJustSaved(month, {
      ...this.snapshot.justSaved[month],
      ...Object.fromEntries(caughtUp),
    });
    this.setDrafts(
      month,
      Object.fromEntries(
        Object.entries(drafts).filter(([key]) => !caughtUp.has(key)),
      ),
    );
    const timer = setTimeout(() => {
      this.markTimers.delete(timer);
      this.clearMarks(month, caughtUp);
    }, SAVED_MARK_MS);
    this.markTimers.add(timer);
  }

  /** Stops waiting timers; waiting edits stay unsent. */
  dispose(): void {
    for (const timer of this.timers.values()) clearTimeout(timer);
    this.timers.clear();
    for (const timer of this.markTimers) clearTimeout(timer);
    this.markTimers.clear();
  }

  // A page going away can't wait for the request out, so `keepalive` sends at
  // once. It sends failed edits too, as it is their last chance, and edits
  // being sent, as the page going away cancels their request; otherwise the edits
  // wait for the request out to return. That one case can still land out of
  // order (a field edited again and the page closed before its last save
  // returns), which is accepted as rare.
  private sendWaiting(month: string, keepalive: boolean): void {
    if (this.sending.has(month) && !keepalive) return;
    const drafts = this.snapshot.drafts[month] ?? {};
    const waiting = Object.entries(drafts).filter(
      ([, draft]) =>
        draft.status === "pending" ||
        (keepalive && (draft.status === "failed" || draft.status === "saving")),
    );
    if (waiting.length === 0) return;
    const sent = new Map(waiting.map(([key, draft]) => [key, draft.edit]));
    const values: InputValues = Object.fromEntries(
      waiting.map(([key, draft]) => [key, draft.value]),
    );
    this.update(month, sent, { status: "saving" });
    // A page-leaving send is never waited on, so it doesn't hold the month.
    if (!keepalive) this.sending.add(month);
    void this.deliver(month, values, sent, keepalive);
  }

  private async deliver(
    month: string,
    values: InputValues,
    sent: Map<InputFieldKey, number>,
    keepalive: boolean,
  ): Promise<void> {
    try {
      const storedAt = await this.send(month, toPatch(values), { keepalive });
      this.update(month, sent, { status: "stored", storedAt });
      this.snapshot = {
        ...this.snapshot,
        savedMonths: new Set([...this.snapshot.savedMonths, month]),
      };
      this.emit();
    } catch (error) {
      if (error instanceof MonthClosedError) {
        // A closed month can't take edits, so they are dropped, not failed,
        // and the month is marked refused so the page shows it read-only.
        this.clearTimer(month);
        this.snapshot = {
          ...this.snapshot,
          refusedMonths: new Set([...this.snapshot.refusedMonths, month]),
        };
        this.setDrafts(month, {});
      } else {
        this.update(month, sent, { status: "failed" });
      }
    }
    if (keepalive) return;
    this.sending.delete(month);
    // Send what was edited meanwhile, unless typing is still going on.
    if (!this.timers.has(month)) this.sendWaiting(month, false);
  }

  // Moves each sent field to `state`, unless it has been edited again since.
  private update(
    month: string,
    sent: Map<InputFieldKey, number>,
    state: DraftState,
  ): void {
    const drafts = this.snapshot.drafts[month] ?? {};
    this.setDrafts(
      month,
      mapDrafts(drafts, (draft, key) =>
        sent.get(key) === draft.edit ? { ...draft, ...state } : draft,
      ),
    );
  }

  private setDrafts(month: string, drafts: Record<InputFieldKey, Draft>) {
    this.snapshot = {
      ...this.snapshot,
      drafts: { ...this.snapshot.drafts, [month]: drafts },
    };
    this.emit();
  }

  // Drops the marks of `marked`, unless the field has been saved again since.
  private clearMarks(month: string, marked: Map<InputFieldKey, number>): void {
    const marks = this.snapshot.justSaved[month] ?? {};
    this.setJustSaved(
      month,
      Object.fromEntries(
        Object.entries(marks).filter(([key, edit]) => marked.get(key) !== edit),
      ),
    );
  }

  private setJustSaved(month: string, marks: Record<InputFieldKey, number>) {
    this.snapshot = {
      ...this.snapshot,
      justSaved: { ...this.snapshot.justSaved, [month]: marks },
    };
    this.emit();
  }

  private clearTimer(month: string): void {
    const timer = this.timers.get(month);
    if (timer !== undefined) clearTimeout(timer);
    this.timers.delete(month);
  }

  private emit(): void {
    for (const listener of this.listeners) listener();
  }
}
