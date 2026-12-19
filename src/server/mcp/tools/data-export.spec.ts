import type { McpServer } from "@modelcontextprotocol/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/data/user-export", () => ({
  exportUserData: vi.fn(),
}));

import type { DataExport } from "@/lib/data-export/format";
import { exportUserData } from "@/server/data/user-export";
import { registerDataExportTools } from "@/server/mcp/tools/data-export";

type ToolCallback = (
  args: Record<string, never>,
  ctx: { http?: { authInfo?: { extra?: Record<string, unknown> } } },
) => Promise<{ content: { text: string }[]; isError?: boolean }>;

const EXPORTED: DataExport = {
  data: { settings: { reconciliationPosture: "balanced" } },
  exportedAt: "2026-12-16T18:00:00.000Z",
  format: "personal-budget-export",
  version: 1,
};

function registeredTool(): ToolCallback {
  const registerTool = vi.fn();
  registerDataExportTools({ registerTool } as unknown as McpServer);
  return registerTool.mock.calls[0]?.[2] as ToolCallback;
}

beforeEach(() => {
  vi.mocked(exportUserData).mockResolvedValue({
    exported: EXPORTED,
    text: JSON.stringify(EXPORTED, null, 2),
  });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("export_user_data", () => {
  it("exports the verified caller's data", async () => {
    await registeredTool()(
      {},
      { http: { authInfo: { extra: { uid: "uid-7" } } } },
    );
    expect(vi.mocked(exportUserData).mock.calls[0]?.[0]).toBe("uid-7");
  });

  it("returns the same document the route serves", async () => {
    const result = await registeredTool()(
      {},
      { http: { authInfo: { extra: { uid: "uid-7" } } } },
    );
    expect(JSON.parse(result.content[0]?.text ?? "")).toEqual(EXPORTED);
  });

  it("reads nothing without a verified uid", async () => {
    await registeredTool()({}, {});
    expect(exportUserData).not.toHaveBeenCalled();
  });
});
