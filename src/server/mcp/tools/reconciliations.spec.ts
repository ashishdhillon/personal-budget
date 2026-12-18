import type { CallToolResult, McpServer } from "@modelcontextprotocol/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/data/read-month", () => ({
  readReconciliationMonth: vi.fn(),
}));

import { Posture } from "@/lib/firebase/schema/investments";
import {
  readReconciliationMonth,
  type ReconciliationMonthRead,
} from "@/server/data/read-month";
import { registerReconciliationTools } from "@/server/mcp/tools/reconciliations";

type ToolCallback = (
  args: { month: string },
  ctx: { http?: { authInfo?: { extra?: Record<string, unknown> } } },
) => Promise<CallToolResult>;

const read: ReconciliationMonthRead = {
  hasEnded: true,
  outcome: {
    completeness: { isComplete: true, missingAccountIds: [] },
    estimatedExpenseIds: ["electric"],
    holdingsNeeded: false,
    missingCardIds: [],
    missingHoldingIds: [],
    result: undefined,
  },
  posture: Posture.Aggressive,
  reconciliation: null,
};

interface InputSchema {
  safeParse: (value: unknown) => { success: boolean };
}

// Registers the tools on a stand-in server and returns how get_reconciliation was registered.
function getReconciliationRegistration(): unknown[] {
  const registerTool = vi.fn();
  registerReconciliationTools({ registerTool } as unknown as McpServer);
  return (
    registerTool.mock.calls.find(([name]) => name === "get_reconciliation") ??
    []
  );
}

function getReconciliationCallback(): ToolCallback {
  return getReconciliationRegistration()[2] as ToolCallback;
}

function getReconciliationInputSchema(): InputSchema {
  const config = getReconciliationRegistration()[1] as {
    inputSchema: InputSchema;
  };
  return config.inputSchema;
}

function callAs(uid: string, month: string): Promise<CallToolResult> {
  return getReconciliationCallback()(
    { month },
    { http: { authInfo: { extra: { uid } } } },
  );
}

beforeEach(() => {
  vi.mocked(readReconciliationMonth).mockReset();
});

describe("get_reconciliation", () => {
  it("reads the caller's month", async () => {
    vi.mocked(readReconciliationMonth).mockResolvedValue(read);
    await callAs("uid-1", "2026-11");
    expect(
      vi.mocked(readReconciliationMonth).mock.calls[0]?.slice(0, 2),
    ).toEqual(["uid-1", "2026-11"]);
  });

  it("returns what the Reconcile page's read returns", async () => {
    vi.mocked(readReconciliationMonth).mockResolvedValue(read);
    const result = await callAs("uid-1", "2026-11");
    const content = result.content[0];
    expect(
      content?.type === "text" ? JSON.parse(content.text) : undefined,
    ).toEqual(read);
  });

  it.each([
    ["accepts a YYYY-MM month", "2026-11", true],
    ["rejects month 13", "2026-13", false],
    ["rejects a full date", "2026-11-01", false],
  ])("%s in its input schema", (_name, month, valid) => {
    expect(getReconciliationInputSchema().safeParse({ month }).success).toBe(
      valid,
    );
  });

  it("fails a month the read can't parse, behind the input schema", async () => {
    vi.mocked(readReconciliationMonth).mockResolvedValue(undefined);
    expect(await callAs("uid-1", "2026-13")).toMatchObject({
      content: [{ text: expect.stringContaining("YYYY-MM") }],
      isError: true,
    });
  });
});
