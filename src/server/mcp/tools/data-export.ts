import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

import { exportUserData } from "@/server/data/user-export";
import { defineTool } from "@/server/mcp/define-tool";
import { DATA_EXPORT } from "@/server/mcp/scopes";

const exportUserDataTool = defineTool({
  name: "export_user_data",
  title: "Export user data",
  description:
    "Export everything stored for the authenticated user, exactly as stored (raw, unparsed), as the same JSON document the profile page's Export button downloads: { format, version, exportedAt, appRelease, data }. Fails when the export is over 4 MB.",
  inputSchema: z.object({}),
  scopes: [DATA_EXPORT],
  handler: async (ctx) => (await exportUserData(ctx.uid, new Date())).exported,
});

export function registerDataExportTools(server: McpServer): void {
  exportUserDataTool(server);
}
