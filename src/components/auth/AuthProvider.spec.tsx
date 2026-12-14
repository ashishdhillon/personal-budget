import { act, cleanup, render, screen } from "@testing-library/react";
import { onAuthStateChanged } from "firebase/auth";
import { usePathname } from "next/navigation";
import { useContext } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  isSharedSignInEnabled,
  reconcileSharedSignIn,
} from "@/services/shared-sign-in";

import { AuthContext, AuthProvider } from "./AuthProvider";

vi.mock("firebase/auth", () => ({ onAuthStateChanged: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: vi.fn() }));
vi.mock("@/lib/firebase/client", () => ({ getClientAuth: vi.fn() }));
vi.mock("@/services/shared-sign-in", () => ({
  isSharedSignInEnabled: vi.fn(),
  reconcileSharedSignIn: vi.fn(),
}));

const reload = vi.fn();

function Probe() {
  const { user, loading } = useContext(AuthContext);
  return <p>{loading ? "loading" : (user?.uid ?? "signed-out")}</p>;
}

async function renderProvider() {
  const view = render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );
  await act(() => Promise.resolve());
  return view;
}

function stubFirebaseUser(uid?: string) {
  vi.mocked(onAuthStateChanged).mockImplementation((_auth, listener) => {
    (listener as (user: unknown) => void)(uid === undefined ? null : { uid });
    return vi.fn();
  });
}

beforeEach(() => {
  vi.mocked(usePathname).mockReturnValue("/ledgers");
  vi.mocked(isSharedSignInEnabled).mockReturnValue(true);
  vi.mocked(reconcileSharedSignIn).mockResolvedValue({
    status: "signed-in",
    expiresAt: Date.now() + 3_600_000,
  });
  vi.spyOn(window.location, "reload").mockImplementation(reload);
  stubFirebaseUser();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.resetAllMocks();
});

describe("AuthProvider where sign-in is not shared", () => {
  beforeEach(() => {
    vi.mocked(isSharedSignInEnabled).mockReturnValue(false);
  });

  it("never contacts the exchange", async () => {
    await renderProvider();
    expect(reconcileSharedSignIn).not.toHaveBeenCalled();
  });

  it("reports signed out as soon as Firebase does", async () => {
    await renderProvider();
    expect(screen.getByText("signed-out")).toBeDefined();
  });
});

describe("AuthProvider where sign-in is shared", () => {
  it("stays loading on a protected page until there is a user", async () => {
    await renderProvider();
    expect(screen.getByText("loading")).toBeDefined();
  });

  it("exposes the user once signed in", async () => {
    stubFirebaseUser("user-1");
    await renderProvider();
    expect(screen.getByText("user-1")).toBeDefined();
  });

  it("does not exchange on a public page", async () => {
    vi.mocked(usePathname).mockReturnValue("/sign-in");
    await renderProvider();
    expect(reconcileSharedSignIn).not.toHaveBeenCalled();
  });

  it("reports signed out on a public page", async () => {
    vi.mocked(usePathname).mockReturnValue("/sign-in");
    await renderProvider();
    expect(screen.getByText("signed-out")).toBeDefined();
  });

  it("reloads when the cookie no longer matches", async () => {
    vi.mocked(reconcileSharedSignIn).mockResolvedValue({ status: "stale" });
    await renderProvider();
    expect(reload).toHaveBeenCalledOnce();
  });

  it("hides the previous user while reloading", async () => {
    stubFirebaseUser("user-1");
    vi.mocked(reconcileSharedSignIn).mockResolvedValue({ status: "stale" });
    await renderProvider();
    expect(screen.getByText("loading")).toBeDefined();
  });

  it("does not reload when the exchange fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.mocked(reconcileSharedSignIn).mockRejectedValue(new Error("offline"));
    await renderProvider();
    expect(reload).not.toHaveBeenCalled();
  });

  it("checks again when the tab regains focus", async () => {
    await renderProvider();
    await act(async () => {
      window.dispatchEvent(new Event("focus"));
      await Promise.resolve();
    });
    expect(reconcileSharedSignIn).toHaveBeenCalledTimes(2);
  });

  it("checks again when the session expires", async () => {
    vi.useFakeTimers();
    vi.mocked(reconcileSharedSignIn).mockResolvedValue({
      status: "signed-in",
      expiresAt: Date.now() + 120_000,
    });
    await renderProvider();
    await act(() => vi.advanceTimersByTimeAsync(120_000));
    expect(reconcileSharedSignIn).toHaveBeenCalledTimes(2);
  });

  it("retries after a failed exchange", async () => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.mocked(reconcileSharedSignIn).mockRejectedValueOnce(
      new Error("offline"),
    );
    await renderProvider();
    await act(() => vi.advanceTimersByTimeAsync(60_000));
    expect(reconcileSharedSignIn).toHaveBeenCalledTimes(2);
  });

  it("abandons a check in flight when the page changes", async () => {
    const view = await renderProvider();
    const signal = vi.mocked(reconcileSharedSignIn).mock.calls[0]?.[0];
    view.unmount();
    expect(signal?.aborted).toBe(true);
  });
});
