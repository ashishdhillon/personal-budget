import { describe, expect, it, vi } from "vitest";

import { fieldSaves } from "@/lib/reconciliation/input-draft-status";
import {
  InputDraftStore,
  SAVED_MARK_MS,
} from "@/lib/reconciliation/input-draft-store";
import {
  CHECKING,
  fakeStoreTimers,
  MONTH,
  storedAt,
} from "@/lib/reconciliation/input-draft-store-tests/fixtures";
import type { SendPatch } from "@/lib/reconciliation/input-drafts";

fakeStoreTimers();

// An edit of checking, stored, and seen in the stored inputs.
async function savedStore() {
  const send = vi.fn<SendPatch>().mockResolvedValue(storedAt);
  const store = new InputDraftStore(send);
  store.edit(MONTH, CHECKING, 1500);
  store.flush(MONTH);
  await vi.advanceTimersByTimeAsync(0);
  store.settle(MONTH, storedAt);
  return store;
}

describe("InputDraftStore — saved marks", () => {
  it("marks a field saved once the stored inputs catch up with it", async () => {
    const store = await savedStore();
    expect(fieldSaves(store.getSnapshot(), MONTH)[CHECKING]?.state).toBe(
      "saved",
    );
  });

  it("drops the mark after a moment", async () => {
    const store = await savedStore();
    vi.advanceTimersByTime(SAVED_MARK_MS);
    expect(fieldSaves(store.getSnapshot(), MONTH)).toEqual({});
  });

  it("keeps the mark of a later save of the field", async () => {
    const store = await savedStore();
    vi.advanceTimersByTime(SAVED_MARK_MS / 2);
    const later = new Date(storedAt.getTime() + 1);
    store.edit(MONTH, CHECKING, 1600);
    store.flush(MONTH);
    await vi.advanceTimersByTimeAsync(0);
    // The send mock answers every save with `storedAt`, so settle at it.
    store.settle(MONTH, later);
    vi.advanceTimersByTime(SAVED_MARK_MS / 2);
    expect(fieldSaves(store.getSnapshot(), MONTH)[CHECKING]?.state).toBe(
      "saved",
    );
  });

  it("stops dropping marks once disposed", async () => {
    const store = await savedStore();
    store.dispose();
    vi.advanceTimersByTime(SAVED_MARK_MS);
    expect(fieldSaves(store.getSnapshot(), MONTH)[CHECKING]?.state).toBe(
      "saved",
    );
  });
});
