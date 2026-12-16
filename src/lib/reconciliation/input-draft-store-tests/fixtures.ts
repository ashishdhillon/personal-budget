import { afterEach, beforeEach, vi } from "vitest";

import type { SendPatch } from "@/lib/reconciliation/input-drafts";

export const MONTH = "2026-12";
export const CHECKING = "accountBalances/checking";
export const storedAt = new Date("2026-12-12T09:00:00.000Z");

/** A send whose responses the test settles one by one. */
export function controlledSend() {
  const calls: {
    resolve: (at: Date) => void;
    reject: (error: Error) => void;
  }[] = [];
  const send = vi.fn<SendPatch>(
    () =>
      new Promise<Date>((resolve, reject) => {
        calls.push({ reject, resolve });
      }),
  );
  return { calls, send };
}

// Lets settled sends finish; timers are fake, so no debounce fires meanwhile.
export async function flushPromises() {
  await vi.advanceTimersByTimeAsync(0);
}

/** Fakes the store's timers for each test of the calling file. */
export function fakeStoreTimers() {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });
}
