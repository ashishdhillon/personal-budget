import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  type NewerSavedCopyOptions,
  useNewerSavedCopy,
} from "@/hooks/use-newer-saved-copy";
import { makeReconciliation } from "@/lib/reconciliation/fixtures";

afterEach(cleanup);

const opened = makeReconciliation();
const newer = makeReconciliation({
  savedAt: new Date(opened.savedAt.getTime() + 60_000),
});

/**
 * Renders the hook for an edited month that was then saved elsewhere. Its calls
 * take effect as on the page, so it settles.
 */
function renderNewerCopy(overrides: Partial<NewerSavedCopyOptions> = {}) {
  const settle = () => {
    options.startedFrom = options.saved;
  };
  const options: NewerSavedCopyOptions = {
    continueFromSaved: vi.fn(settle),
    hasEdits: true,
    isReady: true,
    lastSaved: undefined,
    loadSaved: vi.fn(settle),
    saved: newer,
    startedFrom: opened,
    ...overrides,
  };
  const { result } = renderHook(() => useNewerSavedCopy(options));
  return { options, result };
}

describe("useNewerSavedCopy", () => {
  it("asks when the newer copy would drop an edit", () => {
    expect(renderNewerCopy().result.current).toBe(true);
  });

  it("loads the newer copy when there is no edit to drop", () => {
    const { options } = renderNewerCopy({ hasEdits: false });
    expect(options.loadSaved).toHaveBeenCalled();
  });

  it("doesn't ask when the month hasn't been saved again", () => {
    expect(renderNewerCopy({ saved: opened }).result.current).toBe(false);
  });

  it("waits until the page is ready", () => {
    expect(renderNewerCopy({ isReady: false }).result.current).toBe(false);
  });

  it("carries on from this page's own save", () => {
    const { options } = renderNewerCopy({ lastSaved: newer });
    expect(options.continueFromSaved).toHaveBeenCalled();
  });
});
