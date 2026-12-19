import type { CallToolResult, McpServer } from "@modelcontextprotocol/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/data/expense-history", () => ({
  readExpenseHistory: vi.fn(),
}));
vi.mock("@/server/data/read-month", () => ({
  readReconciliationMonth: vi.fn(),
}));

import { Posture } from "@/lib/firebase/schema/investments";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";
import {
  type ExpenseHistoryRead,
  readExpenseHistory,
} from "@/server/data/expense-history";
import {
  readReconciliationMonth,
  type ReconciliationMonthRead,
} from "@/server/data/read-month";
import { registerReconciliationTools } from "@/server/mcp/tools/reconciliations";

type ToolCallback = (
  args: { id?: string; month: string },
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

// Registers the tools on a stand-in server and returns how `name` was registered.
function registrationOf(name: string): unknown[] {
  const registerTool = vi.fn();
  registerReconciliationTools({ registerTool } as unknown as McpServer);
  return registerTool.mock.calls.find(([tool]) => tool === name) ?? [];
}

function inputSchemaOf(name: string): InputSchema {
  const config = registrationOf(name)[1] as { inputSchema: InputSchema };
  return config.inputSchema;
}

function callAs(
  uid: string,
  month: string,
  { id, name = "get_reconciliation" }: { id?: string; name?: string } = {},
): Promise<CallToolResult> {
  const callback = registrationOf(name)[2] as ToolCallback;
  return callback({ id, month }, { http: { authInfo: { extra: { uid } } } });
}

beforeEach(() => {
  vi.mocked(readExpenseHistory).mockReset();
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
    expect(
      inputSchemaOf("get_reconciliation").safeParse({ month }).success,
    ).toBe(valid);
  });

  it("fails a month the read can't parse, behind the input schema", async () => {
    vi.mocked(readReconciliationMonth).mockResolvedValue(undefined);
    expect(await callAs("uid-1", "2026-13")).toMatchObject({
      content: [{ text: expect.stringContaining("YYYY-MM") }],
      isError: true,
    });
  });
});

describe("get_expense_history", () => {
  const history: ExpenseHistoryRead = {
    average: 131,
    expense: {
      id: "electric",
      name: "Electric Bill",
      type: ReconciliationExpenseType.StatementBalance,
      typicalAmount: 120,
    },
    months: [{ amount: 131, estimated: false, month: "2026-11" }],
  };
  const tool = { id: "electric", name: "get_expense_history" };

  it("reads the caller's expense up to the month", async () => {
    vi.mocked(readExpenseHistory).mockResolvedValue(history);
    await callAs("uid-1", "2026-11", tool);
    expect(vi.mocked(readExpenseHistory).mock.calls[0]?.slice(0, 3)).toEqual([
      "uid-1",
      "electric",
      "2026-11",
    ]);
  });

  it("returns what the Expenses page's read returns", async () => {
    vi.mocked(readExpenseHistory).mockResolvedValue(history);
    const content = (await callAs("uid-1", "2026-11", tool)).content[0];
    expect(
      content?.type === "text" ? JSON.parse(content.text) : undefined,
    ).toEqual(history);
  });

  it("rejects month 13 in its input schema", () => {
    expect(
      inputSchemaOf("get_expense_history").safeParse({
        id: "electric",
        month: "2026-13",
      }).success,
    ).toBe(false);
  });

  it("fails for an expense that doesn't exist", async () => {
    vi.mocked(readExpenseHistory).mockResolvedValue(undefined);
    expect(await callAs("uid-1", "2026-11", tool)).toEqual({
      content: [{ type: "text", text: "Expense not found: electric" }],
      isError: true,
    });
  });
});
