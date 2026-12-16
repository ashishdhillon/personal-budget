import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useWarnBeforeLeaving } from "@/hooks/use-warn-before-leaving";

const WARNING = "Leave with unsaved changes?";

let confirmSpy: ReturnType<typeof vi.fn<(message?: string) => boolean>>;

beforeEach(() => {
  window.history.replaceState(undefined, "", "/reconcile");
  confirmSpy = vi.fn(() => false);
  vi.stubGlobal("confirm", confirmSpy);
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

// Fires `beforeunload` and says whether a listener asked for the prompt.
function leavingIsWarned(): boolean {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
}

// Clicks a link to `href` and says whether the click was let through.
function clickLink(
  href: string,
  init: MouseEventInit = {},
  attributes: Record<string, string> = {},
): boolean {
  const link = document.createElement("a");
  link.href = href;
  for (const [name, value] of Object.entries(attributes)) {
    link.setAttribute(name, value);
  }
  document.body.append(link);
  const event = new MouseEvent("click", {
    bubbles: true,
    button: 0,
    cancelable: true,
    ...init,
  });
  link.dispatchEvent(event);
  return !event.defaultPrevented;
}

function renderWarning(warning: string | undefined) {
  return renderHook(
    ({ message }: { message: string | undefined }) => {
      useWarnBeforeLeaving(message);
    },
    { initialProps: { message: warning } },
  );
}

describe("useWarnBeforeLeaving on unload", () => {
  it("asks for the browser's prompt while warning", () => {
    renderWarning(WARNING);
    expect(leavingIsWarned()).toBe(true);
  });

  it("doesn't ask when there is no warning", () => {
    renderWarning(undefined);
    expect(leavingIsWarned()).toBe(false);
  });

  it("stops asking once the warning is gone", () => {
    const { rerender } = renderWarning(WARNING);
    rerender({ message: undefined });
    expect(leavingIsWarned()).toBe(false);
  });

  it("stops asking once unmounted", () => {
    const { unmount } = renderWarning(WARNING);
    unmount();
    expect(leavingIsWarned()).toBe(false);
  });
});

describe("useWarnBeforeLeaving on a link to another page", () => {
  it("asks with the warning", () => {
    renderWarning(WARNING);
    clickLink("/ledgers");
    expect(confirmSpy).toHaveBeenCalledWith(WARNING);
  });

  it("stays when the user cancels", () => {
    renderWarning(WARNING);
    expect(clickLink("/ledgers")).toBe(false);
  });

  it("goes when the user confirms", () => {
    confirmSpy.mockReturnValue(true);
    renderWarning(WARNING);
    expect(clickLink("/ledgers")).toBe(true);
  });

  it("doesn't ask when there is no warning", () => {
    renderWarning(undefined);
    clickLink("/ledgers");
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  it("doesn't ask for a link to the same page", () => {
    renderWarning(WARNING);
    clickLink("/reconcile?month=2026-03");
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  it("doesn't ask for a click that opens a new tab", () => {
    renderWarning(WARNING);
    clickLink("/ledgers", { metaKey: true });
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  it("doesn't ask for a link that opens elsewhere", () => {
    renderWarning(WARNING);
    clickLink("/ledgers", {}, { target: "_blank" });
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  it("doesn't ask for a link off the app, which the unload prompt covers", () => {
    renderWarning(WARNING);
    clickLink("https://example.com/help");
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  it("stops asking once unmounted", () => {
    const { unmount } = renderWarning(WARNING);
    unmount();
    clickLink("/ledgers");
    expect(confirmSpy).not.toHaveBeenCalled();
  });
});
