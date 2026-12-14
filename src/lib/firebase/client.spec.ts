import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("firebase/app", () => ({
  getApps: vi.fn(() => []),
  initializeApp: vi.fn(() => ({ name: "app" })),
}));
vi.mock("firebase/auth", () => ({
  browserPopupRedirectResolver: "popup-resolver",
  getAuth: vi.fn(),
  initializeAuth: vi.fn(),
  inMemoryPersistence: "in-memory",
}));
vi.mock("@/lib/auth/page-user-header", () => ({ sendPageUser: vi.fn() }));

import { getAuth, initializeAuth } from "firebase/auth";

import { sendPageUser } from "@/lib/auth/page-user-header";

function stubPage(appEnv: string, host: string) {
  vi.stubEnv("NEXT_PUBLIC_APP_ENV", appEnv);
  vi.stubGlobal("window", { location: { host } });
}

async function loadClientAuth() {
  const { getClientAuth } = await import("./client");
  getClientAuth();
}

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", "example-staging");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("getClientAuth", () => {
  it("keeps the user in memory only on a PR preview", async () => {
    stubPage("preview", "pr-12.preview.budget.reedmartz.com");
    await loadClientAuth();
    expect(initializeAuth).toHaveBeenCalledWith(expect.anything(), {
      persistence: "in-memory",
      popupRedirectResolver: "popup-resolver",
    });
  });

  it.each([
    ["production", "budget.reedmartz.com"],
    ["staging", "staging.budget.reedmartz.com"],
  ])("uses the default setup on %s", async (appEnv, host) => {
    stubPage(appEnv, host);
    await loadClientAuth();
    expect(getAuth).toHaveBeenCalledOnce();
    expect(initializeAuth).not.toHaveBeenCalled();
    expect(sendPageUser).not.toHaveBeenCalled();
  });
});
