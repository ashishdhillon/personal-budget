import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TEST_USER_COPY } from "@/components/test-user/copy";
import { TestUserSignInView } from "@/components/test-user/TestUserSignInView";

afterEach(cleanup);

function renderView(props: { hasError?: boolean; isPending?: boolean } = {}) {
  const onStart = vi.fn();
  render(<TestUserSignInView name="walk-1" onStart={onStart} {...props} />);
  return onStart;
}

describe("TestUserSignInView", () => {
  it("names the test user", () => {
    renderView();
    expect(
      screen.getByText(TEST_USER_COPY.description("walk-1")),
    ).toBeDefined();
  });

  it.each([
    [TEST_USER_COPY.startSample, "sample"],
    [TEST_USER_COPY.startEmpty, "empty"],
    [TEST_USER_COPY.startKeep, "keep"],
  ])("%s starts with %s", (label, start) => {
    const onStart = renderView();
    fireEvent.click(screen.getByRole("button", { name: label }));
    expect(onStart).toHaveBeenCalledExactlyOnceWith(start);
  });

  it("disables every choice while pending", () => {
    renderView({ isPending: true });
    const buttons = screen.getAllByRole<HTMLButtonElement>("button");
    expect(buttons.map((button) => button.disabled)).toEqual([
      true,
      true,
      true,
    ]);
  });

  it("shows an error", () => {
    renderView({ hasError: true });
    expect(screen.getByRole("alert").textContent).toBe(TEST_USER_COPY.error);
  });
});
