import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("firebase/auth", () => ({ signInWithCustomToken: vi.fn() }));
vi.mock("@/lib/firebase/client", () => ({ getClientAuth: vi.fn() }));

import { signInWithCustomToken } from "firebase/auth";

import { getClientAuth } from "@/lib/firebase/client";

import { reconcileSharedSignIn } from "./shared-sign-in";

const fetchMock = vi.fn();

function makeAuth(uid?: string) {
  return {
    authStateReady: vi.fn().mockResolvedValue(undefined),
    currentUser: uid === undefined ? null : { uid },
  };
}

function respond(status: number, body: unknown = {}) {
  fetchMock.mockResolvedValue(Response.json(body, { status }));
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.mocked(getClientAuth).mockReturnValue(makeAuth() as never);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe("reconcileSharedSignIn", () => {
  it("signs in with the custom token when there is no Firebase user", async () => {
    const auth = makeAuth();
    vi.mocked(getClientAuth).mockReturnValue(auth as never);
    respond(200, { uid: "user-1", expiresAt: 5, customToken: "token" });
    await reconcileSharedSignIn();
    expect(signInWithCustomToken).toHaveBeenCalledWith(auth, "token");
  });

  it("reports signed-in when the cookie is the current user's", async () => {
    vi.mocked(getClientAuth).mockReturnValue(makeAuth("user-1") as never);
    respond(200, { uid: "user-1", expiresAt: 5 });
    expect(await reconcileSharedSignIn()).toEqual({
      status: "signed-in",
      expiresAt: 5,
    });
  });

  it("sends the current user so the server issues no token", async () => {
    vi.mocked(getClientAuth).mockReturnValue(makeAuth("user-1") as never);
    respond(200, { uid: "user-1", expiresAt: 5 });
    await reconcileSharedSignIn();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/session/exchange",
      expect.objectContaining({ body: '{"currentUid":"user-1"}' }),
    );
  });

  it("is stale when the cookie belongs to another user", async () => {
    vi.mocked(getClientAuth).mockReturnValue(makeAuth("user-1") as never);
    respond(200, { uid: "user-2", expiresAt: 5 });
    expect(await reconcileSharedSignIn()).toEqual({ status: "stale" });
  });

  it("is stale when the cookie is missing or rejected", async () => {
    respond(401);
    expect(await reconcileSharedSignIn()).toEqual({ status: "stale" });
  });

  it("throws when the exchange fails for another reason", async () => {
    respond(500);
    await expect(reconcileSharedSignIn()).rejects.toThrow(
      "Failed to exchange the shared session",
    );
  });
});
