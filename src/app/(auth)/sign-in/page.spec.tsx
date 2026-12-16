import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import SignInPage from "@/app/(auth)/sign-in/page";
import { GOOGLE_SIGN_IN_COPY } from "@/components/auth/GoogleSignIn.copy";
import { SIGN_IN_FORM_COPY } from "@/components/auth/SignInForm.copy";
import { AUTHENTICATED_HOME_PATH } from "@/lib/auth-constants";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
const nav = vi.hoisted(() => ({ search: "" }));
const signIn = vi.hoisted(() => vi.fn());
const signInWithGoogle = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(nav.search),
}));
vi.mock("@/services/auth", () => ({ signIn, signInWithGoogle }));

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  nav.search = "";
  signIn.mockResolvedValue(undefined);
  signInWithGoogle.mockResolvedValue(undefined);
});

function clickGoogle() {
  fireEvent.click(
    screen.getByRole("button", { name: GOOGLE_SIGN_IN_COPY.button }),
  );
}

function submitValidForm() {
  fireEvent.change(screen.getByLabelText(SIGN_IN_FORM_COPY.emailLabel), {
    target: { value: "user@example.com" },
  });
  fireEvent.change(screen.getByLabelText(SIGN_IN_FORM_COPY.passwordLabel), {
    target: { value: "correct-horse-battery" },
  });
  fireEvent.click(
    screen.getByRole("button", { name: SIGN_IN_FORM_COPY.submitButton }),
  );
}

describe("SignInPage — redirect", () => {
  it("replaces the route with the dashboard when there is no next param", async () => {
    render(<SignInPage />);
    submitValidForm();
    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith(AUTHENTICATED_HOME_PATH);
    });
  });

  it("replaces the route with a same-origin next param", async () => {
    nav.search = "next=%2Fgoals";
    render(<SignInPage />);
    submitValidForm();
    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith("/goals");
    });
  });

  it("replaces the route with the dashboard for an off-site next param", async () => {
    nav.search = "next=%2F%2Fevil.example";
    render(<SignInPage />);
    submitValidForm();
    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith(AUTHENTICATED_HOME_PATH);
    });
  });
});

describe("SignInPage — Google sign-in", () => {
  it("replaces the route with a same-origin next param", async () => {
    nav.search = "next=%2Fgoals";
    render(<SignInPage />);
    clickGoogle();
    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith("/goals");
    });
  });

  it("replaces the route with the dashboard for an off-site next param", async () => {
    nav.search = "next=%2F%2Fevil.example";
    render(<SignInPage />);
    clickGoogle();
    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith(AUTHENTICATED_HOME_PATH);
    });
  });

  it("shows no error when the popup is closed", async () => {
    signInWithGoogle.mockRejectedValue({ code: "auth/popup-closed-by-user" });
    render(<SignInPage />);
    clickGoogle();
    await waitFor(() => {
      expect(signInWithGoogle).toHaveBeenCalled();
      expect(
        screen
          .getByRole("button", { name: GOOGLE_SIGN_IN_COPY.button })
          .hasAttribute("disabled"),
      ).toBe(false);
    });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the blocked-popup message when the popup is blocked", async () => {
    signInWithGoogle.mockRejectedValue({ code: "auth/popup-blocked" });
    render(<SignInPage />);
    clickGoogle();
    await screen.findByText(GOOGLE_SIGN_IN_COPY.errorPopupBlocked);
    expect(router.replace).not.toHaveBeenCalled();
  });
});
