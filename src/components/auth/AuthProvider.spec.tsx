import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AuthProvider } from "@/components/auth/AuthProvider";

const { listeners, setUnreadableRecordsUser } = vi.hoisted(() => ({
  listeners: [] as ((user: { uid: string } | null) => void)[],
  setUnreadableRecordsUser: vi.fn(),
}));

vi.mock("firebase/auth", () => ({
  onAuthStateChanged: (
    _auth: unknown,
    listener: (user: { uid: string } | null) => void,
  ) => {
    listeners.push(listener);
    return () => undefined;
  },
}));
vi.mock("@/lib/firebase/client", () => ({ getClientAuth: () => ({}) }));
vi.mock("@/lib/firebase/unreadable-records", () => ({
  setUnreadableRecordsUser,
}));

afterEach(() => {
  cleanup();
  listeners.length = 0;
  setUnreadableRecordsUser.mockReset();
});

function signIn(user: { uid: string } | null): void {
  act(() => {
    for (const listener of listeners) listener(user);
  });
}

describe("AuthProvider", () => {
  it("tells the unreadable-records store who signed in", () => {
    render(<AuthProvider>content</AuthProvider>);
    signIn({ uid: "uid-7" });
    expect(setUnreadableRecordsUser).toHaveBeenCalledWith("uid-7");
  });

  it("tells the store when the user signs out", () => {
    render(<AuthProvider>content</AuthProvider>);
    signIn(null);
    expect(setUnreadableRecordsUser).toHaveBeenCalledWith(undefined);
  });
});
