import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase/admin", () => ({
  getAdminAuth: vi.fn(),
}));

import { getAdminAuth } from "@/lib/firebase/admin";

import { resolveIdentity, verifyBearerToken } from "./resolve-identity";

const verifyIdToken = vi.fn();
const verifySessionCookie = vi.fn();

beforeEach(() => {
  vi.mocked(getAdminAuth).mockReturnValue({
    verifyIdToken,
    verifySessionCookie,
  } as never);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("verifyBearerToken", () => {
  it("resolves a valid id token to its uid", async () => {
    verifyIdToken.mockResolvedValue({ uid: "user-1" });
    expect(await verifyBearerToken("id-token")).toEqual({ uid: "user-1" });
    expect(verifyIdToken).toHaveBeenCalledWith("id-token");
  });

  it("refuses a token from a sign-in exchanged from a cookie", async () => {
    verifyIdToken.mockResolvedValue({ uid: "user-1", sharedSession: true });
    expect(await verifyBearerToken("id-token")).toBeUndefined();
  });

  it("returns undefined when verification throws", async () => {
    verifyIdToken.mockRejectedValue(new Error("expired"));
    expect(await verifyBearerToken("id-token")).toBeUndefined();
  });
});

describe("resolveIdentity with the page's user", () => {
  function makePageRequest(pageUser: string): Request {
    return new Request("https://example.test/api/ledgers", {
      headers: { cookie: "session=cookie-value", "x-page-user": pageUser },
    });
  }

  beforeEach(() => {
    verifySessionCookie.mockResolvedValue({ uid: "user-2" });
  });

  it("resolves when the page shows the cookie's user", async () => {
    expect(await resolveIdentity(makePageRequest("user-2"))).toEqual({
      uid: "user-2",
    });
  });

  it("refuses when the page still shows another user", async () => {
    expect(await resolveIdentity(makePageRequest("user-1"))).toBeUndefined();
  });
});

describe("resolveIdentity", () => {
  it("resolves a bearer id token from the Authorization header", async () => {
    verifyIdToken.mockResolvedValue({ uid: "user-1" });
    const request = new Request("https://example.test/api/mcp", {
      headers: { authorization: "Bearer id-token" },
    });
    expect(await resolveIdentity(request)).toEqual({ uid: "user-1" });
  });

  it("resolves a session cookie when there is no bearer token", async () => {
    verifySessionCookie.mockResolvedValue({ uid: "user-2" });
    const request = new Request("https://example.test/api/ledgers", {
      headers: { cookie: "other=1; session=cookie-value" },
    });
    expect(await resolveIdentity(request)).toEqual({ uid: "user-2" });
    expect(verifySessionCookie).toHaveBeenCalledWith("cookie-value", true);
  });

  it("reads the shared cookie rather than a host-only one on a PR preview", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "preview");
    vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", "example-staging");
    verifySessionCookie.mockResolvedValue({ uid: "user-3" });
    const host = "pr-12.preview.budget.reedmartz.com";
    await resolveIdentity(
      new Request(`https://${host}/api/ledgers`, {
        headers: { cookie: "session=stale; preview_session=shared", host },
      }),
    );
    expect(verifySessionCookie).toHaveBeenCalledWith("shared", true);
  });

  it("returns undefined when no credentials are present", async () => {
    const request = new Request("https://example.test/api/ledgers");
    expect(await resolveIdentity(request)).toBeUndefined();
  });
});
