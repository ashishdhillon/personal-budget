import { describe, expect, it, vi } from "vitest";

import {
  draftValues,
  saveStatus,
} from "@/lib/reconciliation/input-draft-status";
import { InputDraftStore } from "@/lib/reconciliation/input-draft-store";
import {
  CHECKING,
  controlledSend,
  fakeStoreTimers,
  flushPromises,
  MONTH,
  storedAt,
} from "@/lib/reconciliation/input-draft-store-tests/fixtures";
import type { SendPatch } from "@/lib/reconciliation/input-drafts";

fakeStoreTimers();

describe("InputDraftStore — responses", () => {
  it("keeps showing an edit stored but not yet seen", async () => {
    const send = vi.fn<SendPatch>().mockResolvedValue(storedAt);
    const store = new InputDraftStore(send);
    store.edit(MONTH, CHECKING, 1500);
    store.flush(MONTH);
    await flushPromises();
    expect(draftValues(store.getSnapshot(), MONTH)).toEqual({
      [CHECKING]: 1500,
    });
  });

  it("drops an edit once the stored inputs show it", async () => {
    const send = vi.fn<SendPatch>().mockResolvedValue(storedAt);
    const store = new InputDraftStore(send);
    store.edit(MONTH, CHECKING, 1500);
    store.flush(MONTH);
    await flushPromises();
    store.settle(MONTH, storedAt);
    expect(draftValues(store.getSnapshot(), MONTH)).toEqual({});
  });

  it("keeps an edit the stored inputs predate", async () => {
    const send = vi.fn<SendPatch>().mockResolvedValue(storedAt);
    const store = new InputDraftStore(send);
    store.edit(MONTH, CHECKING, 1500);
    store.flush(MONTH);
    await flushPromises();
    store.settle(MONTH, new Date(storedAt.getTime() - 1));
    expect(draftValues(store.getSnapshot(), MONTH)).toEqual({
      [CHECKING]: 1500,
    });
  });

  it("keeps an edit made while an older one was being sent", async () => {
    const { calls, send } = controlledSend();
    const store = new InputDraftStore(send);
    store.edit(MONTH, CHECKING, 15);
    store.flush(MONTH);
    store.edit(MONTH, CHECKING, 1500);
    calls[0]?.resolve(storedAt);
    await flushPromises();
    store.settle(MONTH, storedAt);
    expect(draftValues(store.getSnapshot(), MONTH)).toEqual({
      [CHECKING]: 1500,
    });
  });

  it("holds an edit back while the month's last one is being sent", () => {
    const { send } = controlledSend();
    const store = new InputDraftStore(send);
    store.edit(MONTH, CHECKING, 15);
    store.flush(MONTH);
    store.edit(MONTH, CHECKING, 1500);
    store.flush(MONTH);
    expect(send).toHaveBeenCalledOnce();
  });

  it("sends a held-back edit once the last one returns", async () => {
    const { calls, send } = controlledSend();
    const store = new InputDraftStore(send);
    store.edit(MONTH, CHECKING, 15);
    store.flush(MONTH);
    store.edit(MONTH, CHECKING, 1500);
    store.flush(MONTH);
    calls[0]?.resolve(storedAt);
    await flushPromises();
    expect(send).toHaveBeenLastCalledWith(
      MONTH,
      { accountBalances: { checking: 1500 } },
      { keepalive: false },
    );
  });

  it("sends a page-leaving edit without waiting", () => {
    const { send } = controlledSend();
    const store = new InputDraftStore(send);
    store.edit(MONTH, CHECKING, 15);
    store.flush(MONTH);
    store.edit(MONTH, CHECKING, 1500);
    store.flush(undefined, { keepalive: true });
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("still holds the month after a page-leaving send returns first", async () => {
    const { calls, send } = controlledSend();
    const store = new InputDraftStore(send);
    store.edit(MONTH, CHECKING, 15);
    store.flush(MONTH);
    store.edit(MONTH, CHECKING, 1500);
    store.flush(undefined, { keepalive: true });
    calls[1]?.resolve(storedAt);
    await flushPromises();
    store.edit(MONTH, CHECKING, 2000);
    store.flush(MONTH);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("ignores an amount too large to store", () => {
    const send = vi.fn<SendPatch>().mockResolvedValue(storedAt);
    const store = new InputDraftStore(send);
    store.edit(MONTH, CHECKING, Number.POSITIVE_INFINITY);
    expect(draftValues(store.getSnapshot(), MONTH)).toEqual({});
  });

  it("ignores a failure of an edit made again since", async () => {
    const { calls, send } = controlledSend();
    const store = new InputDraftStore(send);
    store.edit(MONTH, CHECKING, 15);
    store.flush(MONTH);
    store.edit(MONTH, CHECKING, 1500);
    calls[0]?.reject(new Error("offline"));
    await flushPromises();
    expect(saveStatus(store.getSnapshot(), MONTH)).toBe("saving");
  });
});
