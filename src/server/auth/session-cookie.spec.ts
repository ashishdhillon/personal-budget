import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ cookies: vi.fn() }));

import { cookies } from "next/headers";

import { clearSessionCookie, setSessionCookie } from "./session-cookie";

const PREVIEW = "pr-12.preview.budget.reedmartz.com";
const set = vi.fn();

beforeEach(() => {
  vi.mocked(cookies).mockResolvedValue({ set } as never);
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("NEXT_PUBLIC_APP_ENV", "preview");
  vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", "example-staging");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("setSessionCookie", () => {
  it("sets the shared cookie for every preview host", async () => {
    await setSessionCookie(PREVIEW, "value", 60);
    expect(set).toHaveBeenCalledWith("preview_session", "value", {
      domain: "preview.budget.reedmartz.com",
      httpOnly: true,
      maxAge: 60,
      path: "/",
      sameSite: "strict",
      secure: true,
    });
  });

  it("drops a leftover host-only cookie on a preview", async () => {
    await setSessionCookie(PREVIEW, "value", 60);
    expect(set).toHaveBeenCalledWith(
      "session",
      "",
      expect.objectContaining({ maxAge: 0 }),
    );
  });

  it.each([
    ["production", "budget.reedmartz.com"],
    ["staging", "staging.budget.reedmartz.com"],
    [undefined, PREVIEW],
  ])(
    "sets only a host-only cookie when the environment is %s",
    async (appEnv, host) => {
      vi.stubEnv("NEXT_PUBLIC_APP_ENV", appEnv);
      await setSessionCookie(host, "value", 60);
      expect(set.mock.calls).toEqual([
        [
          "session",
          "value",
          {
            httpOnly: true,
            maxAge: 60,
            path: "/",
            sameSite: "strict",
            secure: true,
          },
        ],
      ]);
    },
  );
});

describe("clearSessionCookie", () => {
  it("expires both cookies on a preview", async () => {
    await clearSessionCookie(PREVIEW);
    expect(set.mock.calls).toEqual([
      [
        "preview_session",
        "",
        expect.objectContaining({
          domain: "preview.budget.reedmartz.com",
          maxAge: 0,
        }),
      ],
      ["session", "", expect.objectContaining({ maxAge: 0 })],
    ]);
  });
});
