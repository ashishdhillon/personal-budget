import { signInWithCustomToken } from "firebase/auth";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { establishServerSession } from "@/services/auth";
import { signInAsTestUser } from "@/services/test-user";

vi.mock("firebase/auth", () => ({ signInWithCustomToken: vi.fn() }));
vi.mock("@/lib/firebase/client", () => ({
  getClientAuth: vi.fn(() => "client-auth"),
}));
vi.mock("@/services/auth", () => ({ establishServerSession: vi.fn() }));

const fetchMock = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockResolvedValue(Response.json({ token: "custom-token" }));
  vi.mocked(signInWithCustomToken).mockResolvedValue({
    user: "test-user",
  } as never);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("signInAsTestUser", () => {
  it("asks the server for the chosen starting data", async () => {
    await signInAsTestUser("sample");
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      "/api/test-user",
      expect.objectContaining({ method: "POST", body: '{"start":"sample"}' }),
    );
  });

  it("signs in with the returned token", async () => {
    await signInAsTestUser("keep");
    expect(signInWithCustomToken).toHaveBeenCalledWith(
      "client-auth",
      "custom-token",
    );
  });

  it("starts a server session for the signed-in user", async () => {
    await signInAsTestUser("keep");
    expect(establishServerSession).toHaveBeenCalledWith("test-user");
  });

  it("does not sign in when the server refuses", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ error: "not-staging" }, { status: 403 }),
    );
    await expect(signInAsTestUser("keep")).rejects.toThrow("403");
    expect(signInWithCustomToken).not.toHaveBeenCalled();
  });
});
