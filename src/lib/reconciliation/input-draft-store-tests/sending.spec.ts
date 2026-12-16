import { describe, expect, it, vi } from "vitest";

import {
  InputDraftStore,
  SAVE_DEBOUNCE_MS,
} from "@/lib/reconciliation/input-draft-store";
import {
  CHECKING,
  controlledSend,
  fakeStoreTimers,
  MONTH,
  storedAt,
} from "@/lib/reconciliation/input-draft-store-tests/fixtures";
import type { SendPatch } from "@/lib/reconciliation/input-drafts";

fakeStoreTimers();

describe("InputDraftStore — sending", () => {
  it("sends an edit once typing pauses", () => {
    const send = vi.fn<SendPatch>().mockResolvedValue(storedAt);
    const store = new InputDraftStore(send);
    store.edit(MONTH, CHECKING, 1500);
    vi.advanceTimersByTime(SAVE_DEBOUNCE_MS);
    expect(send).toHaveBeenCalledExactlyOnceWith(
      MONTH,
      { accountBalances: { checking: 1500 } },
      { keepalive: false },
    );
  });

  it("sends only the latest edit of a field", () => {
    const send = vi.fn<SendPatch>().mockResolvedValue(storedAt);
    const store = new InputDraftStore(send);
    store.edit(MONTH, CHECKING, 15);
    store.edit(MONTH, CHECKING, 1500);
    store.flush(MONTH);
    expect(send.mock.lastCall?.[1]).toEqual({
      accountBalances: { checking: 1500 },
    });
  });

  it("sends nothing when no edit is waiting", () => {
    const send = vi.fn<SendPatch>();
    new InputDraftStore(send).flush();
    expect(send).not.toHaveBeenCalled();
  });

  it("sends each month's edits to that month", () => {
    const send = vi.fn<SendPatch>().mockResolvedValue(storedAt);
    const store = new InputDraftStore(send);
    store.edit("2026-11", CHECKING, 1);
    store.edit(MONTH, CHECKING, 2);
    store.flush();
    expect(send.mock.calls.map(([month]) => month)).toEqual(["2026-11", MONTH]);
  });

  it("doesn't send an edit already being sent again", () => {
    const { send } = controlledSend();
    const store = new InputDraftStore(send);
    store.edit(MONTH, CHECKING, 1500);
    store.flush(MONTH);
    store.flush(MONTH);
    expect(send).toHaveBeenCalledOnce();
  });
});
