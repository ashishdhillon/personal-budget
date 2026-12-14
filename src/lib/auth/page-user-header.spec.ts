import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { sendPageUser } from "./page-user-header";

const originalFetch = vi.fn();

function sentHeader(): string | null {
  const init = originalFetch.mock.calls[0]?.[1] as RequestInit | undefined;
  return new Headers(init?.headers).get("x-page-user");
}

beforeEach(() => {
  originalFetch.mockResolvedValue(new Response());
  vi.stubGlobal("window", { fetch: originalFetch });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe("sendPageUser", () => {
  it("names the current user on the app's own API requests", async () => {
    sendPageUser({ currentUser: { uid: "user-1" } } as never);
    await window.fetch("/api/ledgers");
    expect(sentHeader()).toBe("user-1");
  });

  it("keeps the caller's own options", async () => {
    sendPageUser({ currentUser: { uid: "user-1" } } as never);
    await window.fetch("/api/ledgers", { method: "POST" });
    expect(originalFetch).toHaveBeenCalledWith(
      "/api/ledgers",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it.each(["https://example.test/api/ledgers", "//example.test/api/"])(
    "never sends the user to another host such as %s",
    async (url) => {
      sendPageUser({ currentUser: { uid: "user-1" } } as never);
      await window.fetch(url);
      expect(sentHeader()).toBeNull();
    },
  );

  it("sends nothing while signed out", async () => {
    sendPageUser({ currentUser: null } as never);
    await window.fetch("/api/ledgers");
    expect(sentHeader()).toBeNull();
  });
});
