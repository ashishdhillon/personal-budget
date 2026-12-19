import { headers } from "next/headers";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import TestUserPage from "@/app/test-user/page.dev";
import type { TestUserSignInProps } from "@/components/test-user/TestUserSignIn";
import { checkTestUserHost } from "@/server/test-user/gate";

vi.mock("next/headers", () => ({ headers: vi.fn() }));
vi.mock("@/server/test-user/gate", () => ({ checkTestUserHost: vi.fn() }));
vi.mock("@/components/test-user/TestUserSignIn", () => ({
  TestUserSignIn: ({ name, nextPath }: TestUserSignInProps) =>
    `[${name} returns to ${nextPath}]`,
}));

// An async server component, so it is called and its result rendered.
async function renderPage(next?: string): Promise<string> {
  return renderToStaticMarkup(
    await TestUserPage({ searchParams: Promise.resolve({ next }) }),
  );
}

beforeEach(() => {
  vi.mocked(headers).mockResolvedValue(new Headers());
  vi.mocked(checkTestUserHost).mockReturnValue({ name: "walk-1" });
});

describe("TestUserPage", () => {
  it("offers the host's test user, returning to the requested page", async () => {
    expect(await renderPage("/accounts")).toContain(
      "[walk-1 returns to /accounts]",
    );
  });

  it.each(["https://example.com", "//example.com", "javascript:alert(1)"])(
    "does not return to %s",
    async (next) => {
      expect(await renderPage(next)).toContain(
        "[walk-1 returns to /dashboard]",
      );
    },
  );

  it("offers no sign-in when the gate refuses", async () => {
    vi.mocked(checkTestUserHost).mockReturnValue({ refusal: "not-staging" });
    expect(await renderPage()).not.toContain("returns to");
  });
});
