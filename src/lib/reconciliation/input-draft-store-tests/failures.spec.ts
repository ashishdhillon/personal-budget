import { describe, expect, it, vi } from "vitest";

import { saveFailures } from "@/lib/reconciliation/input-draft-status";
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
import { MonthClosedError } from "@/lib/reconciliation/month-closed-error";

fakeStoreTimers();

describe("InputDraftStore — failures", () => {
  it("marks an edit that couldn't be stored", async () => {
    const send = vi.fn<SendPatch>().mockRejectedValue(new Error("offline"));
    const store = new InputDraftStore(send);
    store.edit(MONTH, CHECKING, 1500);
    store.flush(MONTH);
    await flushPromises();
    expect(saveFailures(store.getSnapshot())).toEqual({ [MONTH]: [1] });
  });

  it("sends a failed edit again on retry", async () => {
    const send = vi
      .fn<SendPatch>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(storedAt);
    const store = new InputDraftStore(send);
    store.edit(MONTH, CHECKING, 1500);
    store.flush(MONTH);
    await flushPromises();
    store.retry();
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("retries a failed edit of a month no longer shown", async () => {
    const send = vi
      .fn<SendPatch>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(storedAt);
    const store = new InputDraftStore(send);
    store.edit("2026-11", CHECKING, 1500);
    store.flush();
    await flushPromises();
    store.retry();
    expect(send).toHaveBeenLastCalledWith(
      "2026-11",
      { accountBalances: { checking: 1500 } },
      { keepalive: false },
    );
  });

  it("retries only the month named", async () => {
    const send = vi
      .fn<SendPatch>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(storedAt);
    const store = new InputDraftStore(send);
    store.edit("2026-11", CHECKING, 1);
    store.edit(MONTH, CHECKING, 2);
    store.flush();
    await flushPromises();
    store.retry("2026-11");
    expect(send.mock.calls.slice(2).map(([month]) => month)).toEqual([
      "2026-11",
    ]);
  });

  it("sends an edit being sent again as the page goes away", () => {
    const { send } = controlledSend();
    const store = new InputDraftStore(send);
    store.edit(MONTH, CHECKING, 1500);
    store.flush(MONTH);
    store.flush(undefined, { keepalive: true });
    expect(send).toHaveBeenLastCalledWith(
      MONTH,
      { accountBalances: { checking: 1500 } },
      { keepalive: true },
    );
  });

  it("sends a failed edit again as the page goes away", async () => {
    const send = vi
      .fn<SendPatch>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(storedAt);
    const store = new InputDraftStore(send);
    store.edit(MONTH, CHECKING, 1500);
    store.flush(MONTH);
    await flushPromises();
    store.flush(undefined, { keepalive: true });
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("asks for a request that outlives the page when flushed so", () => {
    const send = vi.fn<SendPatch>().mockResolvedValue(storedAt);
    const store = new InputDraftStore(send);
    store.edit(MONTH, CHECKING, 1500);
    store.flush(undefined, { keepalive: true });
    expect(send.mock.lastCall?.[2]).toEqual({ keepalive: true });
  });
});

describe("InputDraftStore — a closed month", () => {
  async function editClosedMonth() {
    const send = vi
      .fn<SendPatch>()
      .mockRejectedValue(new MonthClosedError(MONTH));
    const store = new InputDraftStore(send);
    store.edit(MONTH, CHECKING, 1500);
    store.flush(MONTH);
    await flushPromises();
    return store;
  }

  it("doesn't count a refused edit as a failure", async () => {
    const store = await editClosedMonth();
    expect(saveFailures(store.getSnapshot())).toEqual({});
  });

  it("drops the month's edits", async () => {
    const store = await editClosedMonth();
    expect(store.getSnapshot().drafts[MONTH]).toEqual({});
  });

  it("marks the month refused", async () => {
    const store = await editClosedMonth();
    expect(store.getSnapshot().refusedMonths.has(MONTH)).toBe(true);
  });
});
