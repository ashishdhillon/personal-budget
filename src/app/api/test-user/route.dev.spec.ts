import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/test-user/provision", () => ({
  provisionTestUser: vi.fn(),
}));

import { POST } from "@/app/api/test-user/route.dev";
import { provisionTestUser } from "@/server/test-user/provision";

const STAGING = "personal-budget-staging-a99af";
const PRODUCTION = "personal-budget-7d028";

const VALID_ENV = {
  FIREBASE_CLIENT_EMAIL: `sdk@${STAGING}.iam.gserviceaccount.com`,
  FIREBASE_DATABASE_URL: `https://${STAGING}-default-rtdb.firebaseio.com`,
  FIREBASE_PROJECT_ID: STAGING,
  NEXT_PUBLIC_FIREBASE_DATABASE_URL: `https://${STAGING}-default-rtdb.firebaseio.com`,
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: STAGING,
  NODE_ENV: "development",
};

const VALID_HEADERS = {
  host: "walk-1.localhost:3000",
  origin: "http://walk-1.localhost:3000",
};

function post(
  headers: Record<string, string> = VALID_HEADERS,
  body: unknown = { start: "sample" },
): Promise<Response> {
  return POST(
    new NextRequest("http://localhost:3000/api/test-user", {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    }),
  );
}

async function expectRefusal(response: Response, reason: string) {
  expect(response.status).toBe(403);
  expect(await response.json()).toEqual({ error: reason });
  expect(provisionTestUser).not.toHaveBeenCalled();
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(provisionTestUser).mockResolvedValue("custom-token");
  for (const [key, value] of Object.entries(VALID_ENV)) {
    vi.stubEnv(key, value);
  }
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("POST /api/test-user", () => {
  it("returns a token when every condition holds", async () => {
    const response = await post();
    expect(await response.json()).toEqual({ token: "custom-token" });
  });

  it("takes the user from the host, never from the body", async () => {
    await post(VALID_HEADERS, { start: "empty", name: "other", uid: "other" });
    expect(provisionTestUser).toHaveBeenCalledExactlyOnceWith(
      "walk-1",
      "empty",
    );
  });

  it("rejects an unknown start", async () => {
    const response = await post(VALID_HEADERS, { start: "everything" });
    expect(response.status).toBe(400);
    expect(provisionTestUser).not.toHaveBeenCalled();
  });
});

describe("POST /api/test-user refuses when only one condition fails", () => {
  it.each(["production", "test"])("NODE_ENV is %s", async (nodeEnv) => {
    vi.stubEnv("NODE_ENV", nodeEnv);
    await expectRefusal(await post(), "not-development");
  });

  it.each(["localhost:3000", "192.168.1.20:3000", "a.b.localhost:3000"])(
    "the host is %s",
    async (host) => {
      await expectRefusal(
        await post({ host, origin: `http://${host}` }),
        "not-test-host",
      );
    },
  );

  it.each([
    ["FIREBASE_CLIENT_EMAIL", `sdk@${PRODUCTION}.iam.gserviceaccount.com`],
    [
      "FIREBASE_DATABASE_URL",
      `https://${PRODUCTION}-default-rtdb.firebaseio.com`,
    ],
    ["FIREBASE_PROJECT_ID", PRODUCTION],
    [
      "NEXT_PUBLIC_FIREBASE_DATABASE_URL",
      `https://${PRODUCTION}-default-rtdb.firebaseio.com`,
    ],
    ["NEXT_PUBLIC_FIREBASE_PROJECT_ID", PRODUCTION],
  ])("%s points at production", async (key, productionValue) => {
    vi.stubEnv(key, productionValue);
    await expectRefusal(await post(), "not-staging");
  });

  it.each([
    "FIREBASE_CLIENT_EMAIL",
    "FIREBASE_DATABASE_URL",
    "FIREBASE_PROJECT_ID",
    "NEXT_PUBLIC_FIREBASE_DATABASE_URL",
    "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  ])("%s is unset", async (key) => {
    vi.stubEnv(key, undefined);
    await expectRefusal(await post(), "not-staging");
  });

  it.each([
    "http://other.localhost:3000",
    "http://walk-1.localhost:4000",
    "https://example.com",
    "null",
  ])("the origin is %s", async (origin) => {
    await expectRefusal(
      await post({ ...VALID_HEADERS, origin }),
      "cross-origin",
    );
  });

  it("the origin is missing", async () => {
    await expectRefusal(
      await post({ host: VALID_HEADERS.host }),
      "cross-origin",
    );
  });
});
