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

function skipTwoRecords(): Promise<unknown> {
  reportUnreadableRecord("ledger-1", new Error("bad shape"));
  reportUnreadableRecord("ledger-2", new Error("bad shape"));
  return Promise.resolve({ things: 3 });
}

// Registers a tool run by `handler`, and calls it as `uid`.
// The scope remembers what it reported per user, so each test uses its own uid.
async function callTool(
  uid: string,
  handler = skipTwoRecords,
): Promise<unknown> {
  const registerTool = vi.fn();
  defineTool({
    description: "Lists things",
    handler,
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
    expect(await callTool("uid-mcp-result")).toMatchObject({
      content: [{ text: JSON.stringify({ things: 3 }, null, 2) }, {}],
      isError: false,
    });
  });

  it("names them to the client", async () => {
    expect(await callTool("uid-mcp-note")).toMatchObject({
      content: [{}, { text: expect.stringContaining("ledger-1, ledger-2") }],
    });
  });

  it("names them when the tool fails", async () => {
    const result = await callTool("uid-mcp-error", () => {
      reportUnreadableRecord("ledger-1", new Error("bad shape"));
      return Promise.reject(new Error("Ledger not found: ledger-1"));
    });
    expect(result).toMatchObject({
      content: [
        { text: "Ledger not found: ledger-1" },
        { text: expect.stringContaining("couldn't be read") },
      ],
      isError: true,
    });
  });
});

describe("defineTool when a tool reads everything", () => {
  it("returns only the result", async () => {
    const result = await callTool("uid-mcp-clean", () => Promise.resolve([]));
    expect(result).toEqual({
      content: [{ text: "[]", type: "text" }],
      isError: false,
    });
  });
});
