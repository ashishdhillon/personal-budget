import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NumberInputScrollGuard } from "@/components/app-shell/NumberInputScrollGuard";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function renderFocusedInput(
  props: React.ComponentPropsWithoutRef<"input"> = {},
) {
  render(<input aria-label="Amount" type="number" {...props} />);
  const input = screen.getByLabelText<HTMLInputElement>("Amount");
  input.focus();
  return input;
}

// The test DOM never steps a value on scroll, so these check the read-only
// state that stops browsers from doing it.
describe("NumberInputScrollGuard", () => {
  it("makes a number input read-only only while the browser handles a scroll", () => {
    render(<NumberInputScrollGuard />);
    const input = renderFocusedInput();
    fireEvent.wheel(input);
    const duringScroll = input.readOnly;
    vi.runAllTimers();
    expect([duringScroll, input.readOnly]).toEqual([true, false]);
  });

  it("makes it editable again after several scrolls in a row", () => {
    render(<NumberInputScrollGuard />);
    const input = renderFocusedInput();
    fireEvent.wheel(input);
    fireEvent.wheel(input);
    const duringScroll = input.readOnly;
    vi.runAllTimers();
    expect([duringScroll, input.readOnly]).toEqual([true, false]);
  });

  it("makes it editable before a key typed during the scroll", () => {
    render(<NumberInputScrollGuard />);
    const input = renderFocusedInput();
    let whenTyped: boolean | undefined;
    input.addEventListener("keydown", () => {
      whenTyped = input.readOnly;
    });
    fireEvent.wheel(input);
    fireEvent.keyDown(input, { key: "5" });
    expect(whenTyped).toBe(false);
  });

  it("lets the page scroll", () => {
    render(<NumberInputScrollGuard />);
    // False if something prevented the scroll.
    expect(fireEvent.wheel(renderFocusedInput())).toBe(true);
  });

  it("leaves a read-only input read-only", () => {
    render(<NumberInputScrollGuard />);
    const input = renderFocusedInput({ readOnly: true });
    fireEvent.wheel(input);
    vi.runAllTimers();
    expect(input.readOnly).toBe(true);
  });

  it("leaves an input without focus alone", () => {
    render(<NumberInputScrollGuard />);
    const input = renderFocusedInput();
    input.blur();
    fireEvent.wheel(input);
    expect(input.readOnly).toBe(false);
  });

  it("leaves other inputs alone", () => {
    render(<NumberInputScrollGuard />);
    const input = renderFocusedInput({ type: "text" });
    fireEvent.wheel(input);
    expect(input.readOnly).toBe(false);
  });

  it("stops once it is removed", () => {
    const guard = render(<NumberInputScrollGuard />);
    guard.unmount();
    const input = renderFocusedInput();
    fireEvent.wheel(input);
    expect(input.readOnly).toBe(false);
  });
});
