import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DataRestoreError } from "@/lib/data-export/restore-error";
import { restoreDataExport } from "@/services/data-restore";

const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

async function failureOf(response: Response) {
  fetchMock.mockResolvedValue(response);
  try {
    await restoreDataExport("{}");
    return undefined;
  } catch (error) {
    return error instanceof DataRestoreError ? error.failure : "other";
  }
}

describe("restoreDataExport", () => {
  it("posts the file's text to /api/restore as JSON", async () => {
    fetchMock.mockResolvedValue(new Response("{}"));
    await restoreDataExport('{"a":1}');
    expect(fetchMock.mock.calls[0]).toEqual([
      "/api/restore",
      {
        body: '{"a":1}',
        headers: { "Content-Type": "application/json" },
        method: "POST",
      },
    ]);
  });

  it("resolves when the server accepts it", async () => {
    expect(await failureOf(new Response("{}"))).toBeUndefined();
  });

  it("reports the problem the server names", async () => {
    expect(
      await failureOf(
        Response.json({ problem: "unstorable" }, { status: 400 }),
      ),
    ).toBe("unstorable");
  });

  it("passes on where the server found an unstorable value", async () => {
    const unstorable = { path: ["data", "bad.key"], reason: "bad-key" };
    fetchMock.mockResolvedValue(
      Response.json({ problem: "unstorable", unstorable }, { status: 400 }),
    );
    let found: unknown;
    try {
      await restoreDataExport("{}");
    } catch (error) {
      found = error instanceof DataRestoreError ? error.unstorable : undefined;
    }
    expect(found).toEqual(unstorable);
  });

  it("reports a session that has ended", async () => {
    expect(await failureOf(new Response("", { status: 401 }))).toBe(
      "signed-out",
    );
  });

  it("reports a file too large to send", async () => {
    expect(await failureOf(new Response("", { status: 413 }))).toBe(
      "too-large",
    );
  });

  it("reports an unexplained failure", async () => {
    expect(await failureOf(new Response("oops", { status: 500 }))).toBe(
      "failed",
    );
  });
});
