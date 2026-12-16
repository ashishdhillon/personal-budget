import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  dismissSaveFailureToast,
  showSaveFailureToast,
} from "@/components/reconcile/save-failure-toast";
import { useSaveFailureToasts } from "@/hooks/use-save-failure-toasts";

vi.mock("@/components/reconcile/save-failure-toast", () => ({
  dismissSaveFailureToast: vi.fn(),
  showSaveFailureToast: vi.fn(),
}));

const TOAST_ID = 41;

const MARCH = "2026-03";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderToasts(failures: Record<string, number[]>) {
  vi.mocked(showSaveFailureToast).mockReturnValue(TOAST_ID);
  const retry = vi.fn();
  const hook = renderHook(
    ({ current }: { current: Record<string, number[]> }) => {
      useSaveFailureToasts(current, retry);
    },
    { initialProps: { current: failures } },
  );
  return { ...hook, retry };
}

describe("useSaveFailureToasts", () => {
  it("shows a toast for a month with failed edits", () => {
    renderToasts({ [MARCH]: [3] });
    expect(showSaveFailureToast).toHaveBeenCalledExactlyOnceWith(
      MARCH,
      expect.any(Function),
    );
  });

  it("retries that month from its toast", () => {
    const { retry } = renderToasts({ [MARCH]: [3] });
    vi.mocked(showSaveFailureToast).mock.calls[0]?.[1]();
    expect(retry).toHaveBeenCalledExactlyOnceWith(MARCH);
  });

  it("doesn't show it again for the same failures", () => {
    const { rerender } = renderToasts({ [MARCH]: [3] });
    rerender({ current: { [MARCH]: [3] } });
    expect(showSaveFailureToast).toHaveBeenCalledOnce();
  });

  it("shows it again for a new failure", () => {
    const { rerender } = renderToasts({ [MARCH]: [3] });
    rerender({ current: { [MARCH]: [3, 4] } });
    expect(showSaveFailureToast).toHaveBeenCalledTimes(2);
  });

  it("keeps the toast when a failure is no longer one", () => {
    const { rerender } = renderToasts({ [MARCH]: [3, 4] });
    rerender({ current: { [MARCH]: [4] } });
    expect(showSaveFailureToast).toHaveBeenCalledOnce();
  });

  it("doesn't take the toast away when a failure is no longer one", () => {
    const { rerender } = renderToasts({ [MARCH]: [3, 4] });
    rerender({ current: { [MARCH]: [4] } });
    expect(dismissSaveFailureToast).not.toHaveBeenCalled();
  });

  it("takes the old toast away when showing a new failure", () => {
    const { rerender } = renderToasts({ [MARCH]: [3] });
    rerender({ current: { [MARCH]: [3, 4] } });
    expect(dismissSaveFailureToast).toHaveBeenCalledExactlyOnceWith(TOAST_ID);
  });

  it("shows it again when a retry fails again", () => {
    const { rerender } = renderToasts({ [MARCH]: [3] });
    rerender({ current: {} });
    rerender({ current: { [MARCH]: [3] } });
    expect(showSaveFailureToast).toHaveBeenCalledTimes(2);
  });

  it("takes the toast away once the month has no failures", () => {
    const { rerender } = renderToasts({ [MARCH]: [3] });
    rerender({ current: {} });
    expect(dismissSaveFailureToast).toHaveBeenCalledExactlyOnceWith(TOAST_ID);
  });

  it("takes every toast away on leaving the page", () => {
    const { unmount } = renderToasts({ [MARCH]: [3] });
    unmount();
    expect(dismissSaveFailureToast).toHaveBeenCalledExactlyOnceWith(TOAST_ID);
  });
});
