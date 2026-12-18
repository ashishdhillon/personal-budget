import type { McpServer } from "@modelcontextprotocol/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { reportUnreadableRecord } from "@/lib/firebase/unreadable-records";
import { defineTool } from "@/server/mcp/define-tool";

const { captureException } = vi.hoisted(() => ({ captureException: vi.fn() }));

vi.mock("@sentry/nextjs", () => ({ captureException }));

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  captureException.mockReset();
  vi.restoreAllMocks();
});

// Registers a tool that meets two unreadable records, and calls it as `uid`.
// The scope remembers what it reported per user, so each test uses its own uid.
async function callTool(uid: string): Promise<unknown> {
  const registerTool = vi.fn();
  defineTool({
    description: "Lists things",
    handler: () => {
      reportUnreadableRecord("ledger-1", new Error("bad shape"));
      reportUnreadableRecord("ledger-2", new Error("bad shape"));
      return Promise.resolve({ things: 3 });
    },
    inputSchema: z.object({}),
    name: "list_things",
    scopes: [],
    title: "List things",
  })({ registerTool } as unknown as McpServer);
  const call = registerTool.mock.calls[0]?.[2] as (
    args: unknown,
    ctx: unknown,
  ) => Promise<unknown>;
  return call({}, { http: { authInfo: { extra: { uid } } } });
}

describe("defineTool when a tool can't read some records", () => {
  it("reports them as one event naming the user", async () => {
    await callTool("uid-mcp-report");
    expect(captureException).toHaveBeenCalledExactlyOnceWith(
      expect.anything(),
      expect.objectContaining({
        extra: { recordCount: 2, recordKeys: ["ledger-1", "ledger-2"] },
        user: { id: "uid-mcp-report" },
      }),
    );
  });

  it("still returns the tool's result", async () => {
    expect(await callTool("uid-mcp-result")).toEqual({
      content: [{ text: JSON.stringify({ things: 3 }, null, 2), type: "text" }],
      isError: false,
    });
  });
});
