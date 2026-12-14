import { FirebaseAuthError } from "firebase-admin/auth";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase/admin", () => ({ getAdminAuth: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));

import { cookies } from "next/headers";

import { getAdminAuth } from "@/lib/firebase/admin";

import { POST } from "./route";

const HOST = "pr-12.preview.budget.reedmartz.com";
const EXP_SECONDS = 1_900_000_000;

const createCustomToken = vi.fn();
const setCookie = vi.fn();
const verifySessionCookie = vi.fn();

interface RequestOptions {
  body?: string;
  headers?: Record<string, string>;
  host?: string;
}

function makeRequest({
  body = "{}",
  headers = {},
  host = HOST,
}: RequestOptions = {}): NextRequest {
  return new NextRequest(`https://${host}/api/auth/session/exchange`, {
    method: "POST",
    body,
    headers: {
      cookie: "session=host-only; preview_session=shared",
      host,
      origin: `https://${host}`,
      ...headers,
    },
  });
}

beforeEach(() => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("NEXT_PUBLIC_APP_ENV", "preview");
  vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", "example-staging");
  vi.stubEnv("FIREBASE_PROJECT_ID", "example-staging");
  vi.mocked(getAdminAuth).mockReturnValue({
    createCustomToken,
    verifySessionCookie,
  } as never);
  vi.mocked(cookies).mockResolvedValue({ set: setCookie } as never);
  verifySessionCookie.mockResolvedValue({ uid: "user-1", exp: EXP_SECONDS });
  createCustomToken.mockResolvedValue("custom-token");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

describe("POST /api/auth/session/exchange", () => {
  it("returns a custom token for the cookie's user", async () => {
    const response = await POST(makeRequest());
    expect(await response.json()).toEqual({
      uid: "user-1",
      expiresAt: EXP_SECONDS * 1000,
      customToken: "custom-token",
    });
  });

  it("verifies the shared cookie, not a host-only one, with revocation", async () => {
    await POST(makeRequest());
    expect(verifySessionCookie).toHaveBeenCalledWith("shared", true);
  });

  it("marks the sign-in as shared so it cannot start a new session", async () => {
    await POST(makeRequest());
    expect(createCustomToken).toHaveBeenCalledWith("user-1", {
      sharedSession: true,
    });
  });

  it("never sets a cookie when exchanging", async () => {
    await POST(makeRequest());
    expect(setCookie).not.toHaveBeenCalled();
  });

  it("is never cached", async () => {
    const response = await POST(makeRequest());
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it("issues no token to a caller that already has a user", async () => {
    const response = await POST(
      makeRequest({ body: JSON.stringify({ currentUid: "user-2" }) }),
    );
    expect(await response.json()).toEqual({
      uid: "user-1",
      expiresAt: EXP_SECONDS * 1000,
    });
  });

  it("works on a local dev server with the ordinary cookie", async () => {
    vi.stubEnv("NODE_ENV", "development");
    await POST(
      makeRequest({
        host: "localhost:3107",
        headers: { origin: "http://localhost:3107" },
      }),
    );
    expect(verifySessionCookie).toHaveBeenCalledWith("host-only", true);
  });
});

describe("POST /api/auth/session/exchange outside previews", () => {
  it.each([
    ["production", "budget.reedmartz.com"],
    ["staging", "staging.budget.reedmartz.com"],
    ["preview", "staging.budget.reedmartz.com"],
    ["unknown", HOST],
    [undefined, HOST],
  ])("returns 404 when APP_ENV is %s on %s", async (appEnv, host) => {
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", appEnv);
    const response = await POST(makeRequest({ host }));
    expect(response.status).toBe(404);
  });

  it("returns 404 when the Admin SDK is not on the staging project", async () => {
    vi.stubEnv("FIREBASE_PROJECT_ID", "example-production");
    const response = await POST(makeRequest());
    expect(response.status).toBe(404);
  });
});

describe("POST /api/auth/session/exchange origin check", () => {
  it.each([
    ["origin", "https://pr-13.preview.budget.reedmartz.com"],
    ["origin", "https://evil.test"],
    ["origin", "null"],
    ["sec-fetch-site", "same-site"],
    ["sec-fetch-site", "cross-site"],
  ])("returns 403 for %s: %s", async (name, value) => {
    const response = await POST(makeRequest({ headers: { [name]: value } }));
    expect(response.status).toBe(403);
  });

  it("returns 403 when there is no origin", async () => {
    const request = makeRequest();
    request.headers.delete("origin");
    const response = await POST(request);
    expect(response.status).toBe(403);
  });
});

describe("POST /api/auth/session/exchange with an unusable cookie", () => {
  it("returns 401 without a cookie", async () => {
    const response = await POST(makeRequest({ headers: { cookie: "a=b" } }));
    expect(response.status).toBe(401);
  });

  it.each([
    "session-cookie-expired",
    "session-cookie-revoked",
    "user-disabled",
    "user-not-found",
  ])("returns 401 for %s", async (code) => {
    verifySessionCookie.mockRejectedValue(
      new FirebaseAuthError({ code, message: "rejected" }),
    );
    const response = await POST(makeRequest());
    expect(response.status).toBe(401);
  });

  it("clears a rejected cookie so the middleware stops accepting it", async () => {
    verifySessionCookie.mockRejectedValue(
      new FirebaseAuthError({
        code: "session-cookie-revoked",
        message: "rejected",
      }),
    );
    await POST(makeRequest());
    expect(setCookie).toHaveBeenCalledWith(
      "preview_session",
      "",
      expect.objectContaining({ maxAge: 0 }),
    );
  });

  it.each([
    "internal-error",
    // How the Admin SDK reports a failure to fetch Google's public keys.
    "argument-error",
  ])("keeps the cookie when Firebase fails with %s", async (code) => {
    const outage = new FirebaseAuthError({ code, message: "unavailable" });
    verifySessionCookie.mockRejectedValue(outage);
    await expect(POST(makeRequest())).rejects.toBe(outage);
    expect(setCookie).not.toHaveBeenCalled();
  });
});
