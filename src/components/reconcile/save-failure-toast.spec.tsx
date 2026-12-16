import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  dismissSaveFailureToast,
  showSaveFailureToast,
} from "@/components/reconcile/save-failure-toast";
import { SAVE_FAILURE_TOAST_COPY as COPY } from "@/components/reconcile/save-failure-toast.copy";
import { Toaster } from "@/components/ui/sonner";
import { formatIsoMonthLong } from "@/lib/dates";

const MARCH = "2026-03";

beforeEach(() => {
  // A frame that comes before Sonner's timeout, as it can in a browser.
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    queueMicrotask(() => {
      callback(0);
    });
    return 0;
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

// Lets Sonner add its toasts and mark the dismissed ones removed.
async function settleToasts() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 500));
  });
}

describe("dismissSaveFailureToast", () => {
  it("takes away a toast dismissed in the tick it was shown", async () => {
    render(<Toaster />);
    act(() => {
      dismissSaveFailureToast(showSaveFailureToast(MARCH, vi.fn()));
    });
    await settleToasts();
    expect(
      screen
        .getByText(COPY.failed(formatIsoMonthLong(MARCH)))
        .closest("[data-sonner-toast]")
        ?.getAttribute("data-removed"),
    ).toBe("true");
  });
});
