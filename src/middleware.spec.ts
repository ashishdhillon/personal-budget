import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { verifySessionCookie } from "@/lib/auth/verify-session-cookie";
import { SESSION_COOKIE_NAME } from "@/lib/auth-constants";
import { config, middleware } from "@/middleware";

// Session-cookie verification (X.509 keys, signature) is exercised in
// verify-session-cookie.spec.ts / x509-spki.spec.ts. Here we mock it to a
// boolean so these tests cover only the routing decisions.
vi.mock("@/lib/auth/verify-session-cookie", () => ({
  verifySessionCookie: vi.fn(),
}));

function setAuthenticated(value: boolean): void {
  vi.mocked(verifySessionCookie).mockResolvedValue(value);
}

function makeRequest(pathname: string, sessionCookie?: string): NextRequest {
  return new NextRequest(`https://example.com${pathname}`, {
    headers:
      sessionCookie === undefined
        ? {}
        : { cookie: `${SESSION_COOKIE_NAME}=${sessionCookie}` },
  });
}

beforeEach(() => {
  setAuthenticated(false);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("middleware", () => {
  it("allows unauthenticated requests to / through without redirecting", async () => {
    const response = await middleware(makeRequest("/"));

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
  });

  it("redirects authenticated requests from / to /dashboard", async () => {
    setAuthenticated(true);

    const response = await middleware(makeRequest("/", "session-cookie"));

    expect(response.headers.get("location")).toBe(
      "https://example.com/dashboard",
    );
  });

  it("redirects authenticated users from /sign-in directly to /dashboard", async () => {
    setAuthenticated(true);

    const response = await middleware(
      makeRequest("/sign-in", "session-cookie"),
    );

    expect(response.headers.get("location")).toBe(
      "https://example.com/dashboard",
    );
  });

  it("redirects authenticated users from /sign-up directly to /dashboard", async () => {
    setAuthenticated(true);

    const response = await middleware(
      makeRequest("/sign-up", "session-cookie"),
    );

    expect(response.headers.get("location")).toBe(
      "https://example.com/dashboard",
    );
  });

  it("redirects authenticated users from /forgot-password directly to /dashboard", async () => {
    setAuthenticated(true);

    const response = await middleware(
      makeRequest("/forgot-password", "session-cookie"),
    );

    expect(response.headers.get("location")).toBe(
      "https://example.com/dashboard",
    );
  });

  it("allows unauthenticated users through to auth routes", async () => {
    const response = await middleware(makeRequest("/sign-in"));

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
  });

  it("redirects unauthenticated requests for a protected route to /sign-in with next", async () => {
    const response = await middleware(makeRequest("/ledgers"));

    const location = response.headers.get("location");
    expect(location).toContain("/sign-in");
    expect(location).toContain("next=%2Fledgers");
  });

  it("allows authenticated requests to a protected route through", async () => {
    setAuthenticated(true);

    const response = await middleware(
      makeRequest("/ledgers", "session-cookie"),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
  });

  it("passes the request's session cookie value to verifySessionCookie", async () => {
    await middleware(makeRequest("/ledgers", "session-cookie"));

    expect(verifySessionCookie).toHaveBeenLastCalledWith(
      "session-cookie",
      process.env["NEXT_PUBLIC_FIREBASE_PROJECT_ID"],
    );
  });
});

describe("/api/auth and sub-paths are excluded from the session check", () => {
  it("allows unauthenticated requests to /api/auth through without redirecting", async () => {
    const response = await middleware(makeRequest("/api/auth"));
    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
  });

  it("allows unauthenticated requests to /api/auth/session through without redirecting", async () => {
    const response = await middleware(makeRequest("/api/auth/session"));
    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
  });
});

describe("config.matcher excludes the whole /api prefix at a segment boundary", () => {
  it("config.matcher pattern contains the segment-boundary api lookahead", () => {
    expect(config.matcher[0]).toMatch(/api\(\?:\/\|\$\)/);
  });
});

describe("all /api routes are excluded from the session redirect", () => {
  it("allows unauthenticated requests to /api/ledgers through (routes self-authorize)", async () => {
    const response = await middleware(makeRequest("/api/ledgers"));
    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
  });

  it("allows unauthenticated requests to /api/mcp through (Bearer-authenticated)", async () => {
    const response = await middleware(makeRequest("/api/mcp"));
    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
  });
});

describe("test user hosts", () => {
  const TEST_HOST = "walk-1.localhost:3000";

  function makeHostRequest(pathname: string, host: string): NextRequest {
    return new NextRequest(`http://localhost:3000${pathname}`, {
      headers: { host },
    });
  }

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("sends a signed-out test host to its test user page under next dev", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const response = await middleware(makeHostRequest("/ledgers", TEST_HOST));
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/test-user?next=%2Fledgers",
    );
  });

  it("sends the signed-out root of a test host to its test user page", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const response = await middleware(makeHostRequest("/", TEST_HOST));
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/test-user?next=%2F",
    );
  });

  it.each([
    ["/", "localhost:3000", "development"],
    ["/", TEST_HOST, "production"],
    ["/sign-in", TEST_HOST, "development"],
  ])("serves %s on %s in %s as usual", async (pathname, host, nodeEnv) => {
    vi.stubEnv("NODE_ENV", nodeEnv);
    const response = await middleware(makeHostRequest(pathname, host));
    expect(response.headers.get("location")).toBeNull();
  });

  it("keeps plain localhost on the normal sign-in page under next dev", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const response = await middleware(
      makeHostRequest("/ledgers", "localhost:3000"),
    );
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/sign-in?next=%2Fledgers",
    );
  });

  it("keeps a test host on the normal sign-in page in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const response = await middleware(makeHostRequest("/ledgers", TEST_HOST));
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/sign-in?next=%2Fledgers",
    );
  });

  it.each([false, true])(
    "opens the test user page under next dev when signed in is %s",
    async (signedIn) => {
      vi.stubEnv("NODE_ENV", "development");
      setAuthenticated(signedIn);
      const response = await middleware(
        makeHostRequest("/test-user", TEST_HOST),
      );
      expect(response.headers.get("location")).toBeNull();
    },
  );

  it("protects the test user path in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const response = await middleware(makeHostRequest("/test-user", TEST_HOST));
    expect(response.headers.get("location")).toContain("/sign-in");
  });
});
