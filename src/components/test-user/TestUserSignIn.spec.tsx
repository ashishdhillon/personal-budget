import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TEST_USER_COPY } from "@/components/test-user/copy";
import { TestUserSignIn } from "@/components/test-user/TestUserSignIn";
import { signInAsTestUser } from "@/services/test-user";

vi.mock("@/services/test-user", () => ({ signInAsTestUser: vi.fn() }));

const assign = vi.fn();

function clickStartSample(): HTMLButtonElement {
  render(<TestUserSignIn name="walk-1" nextPath="/accounts" />);
  const button = screen.getByRole<HTMLButtonElement>("button", {
    name: TEST_USER_COPY.startSample,
  });
  fireEvent.click(button);
  return button;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(window.location, "assign").mockImplementation(assign);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("TestUserSignIn", () => {
  it("opens the requested page after signing in", async () => {
    vi.mocked(signInAsTestUser).mockResolvedValue();
    clickStartSample();
    await waitFor(() => {
      expect(assign).toHaveBeenCalledExactlyOnceWith("/accounts");
    });
  });

  it("shows an error and stays on the page when sign-in fails", async () => {
    vi.mocked(signInAsTestUser).mockRejectedValue(new Error("refused"));
    clickStartSample();
    expect((await screen.findByRole("alert")).textContent).toBe(
      TEST_USER_COPY.error,
    );
    expect(assign).not.toHaveBeenCalled();
  });

  it("lets the tester try again after a failure", async () => {
    vi.mocked(signInAsTestUser).mockRejectedValue(new Error("refused"));
    const button = clickStartSample();
    await screen.findByRole("alert");
    expect(button.disabled).toBe(false);
  });
});
