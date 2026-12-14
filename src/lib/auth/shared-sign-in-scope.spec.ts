import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { sessionCookieName, sharedSignInScope } from "./shared-sign-in-scope";

const PREVIEW = "pr-12.preview.budget.reedmartz.com";

function stubEnv(nodeEnv: string, appEnv: string | undefined) {
  vi.stubEnv("NODE_ENV", nodeEnv);
  vi.stubEnv("NEXT_PUBLIC_APP_ENV", appEnv);
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", "example-staging");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("sharedSignInScope", () => {
  it("is preview on a PR preview host", () => {
    stubEnv("production", "preview");
    expect(sharedSignInScope(PREVIEW)).toBe("preview");
  });

  it.each(["localhost:3000", "localhost", "127.0.0.1:3107"])(
    "is local for a dev server on %s",
    (host) => {
      stubEnv("development", undefined);
      expect(sharedSignInScope(host)).toBe("local");
    },
  );

  it.each(["production", "staging", "development", "", undefined])(
    "is off on a preview host when the app environment is %s",
    (appEnv) => {
      stubEnv("production", appEnv);
      expect(sharedSignInScope(PREVIEW)).toBeUndefined();
    },
  );

  it.each([
    "budget.reedmartz.com",
    "staging.budget.reedmartz.com",
    "preview.budget.reedmartz.com",
    "personal-budget-abc123.vercel.app",
    "pr-12.preview.budget.reedmartz.com.evil.test",
    "evil.test/pr-12.preview.budget.reedmartz.com",
    "pr-12xpreview.budget.reedmartz.com",
    "x.pr-12.preview.budget.reedmartz.com",
    "localhost:3000",
    "",
    null,
    undefined,
  ])("is off for the deployed host %s", (host) => {
    stubEnv("production", "preview");
    expect(sharedSignInScope(host)).toBeUndefined();
  });

  it.each(["192.168.1.5:3000", "localhost.evil.test", PREVIEW])(
    "is off for a dev server reached as %s",
    (host) => {
      stubEnv("development", "preview");
      expect(sharedSignInScope(host)).toBeUndefined();
    },
  );

  it.each(["personal-budget-7d028", "", undefined])(
    "is off for the Firebase project %s",
    (projectId) => {
      stubEnv("production", "preview");
      vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", projectId);
      expect(sharedSignInScope(PREVIEW)).toBeUndefined();
    },
  );
});

describe("sessionCookieName", () => {
  it("is the shared cookie on a PR preview", () => {
    stubEnv("production", "preview");
    expect(sessionCookieName(PREVIEW)).toBe("preview_session");
  });

  it("is the host-only cookie on staging", () => {
    stubEnv("production", "staging");
    expect(sessionCookieName("staging.budget.reedmartz.com")).toBe("session");
  });

  it("is the host-only cookie on a local dev server", () => {
    stubEnv("development", "preview");
    expect(sessionCookieName("localhost:3000")).toBe("session");
  });
});
