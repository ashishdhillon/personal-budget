import { createMcpHandler, withMcpAuth } from "mcp-handler";

import { verifyToken } from "@/server/mcp/auth";
import { registerDataExportTools } from "@/server/mcp/tools/data-export";
import { registerLedgerTools } from "@/server/mcp/tools/ledgers";
import { registerReconciliationTools } from "@/server/mcp/tools/reconciliations";
import { registerSavingsGoalTools } from "@/server/mcp/tools/savings-goals";
import { registerTransactionTools } from "@/server/mcp/tools/transactions";

const handler = createMcpHandler(
  (server) => {
    registerDataExportTools(server);
    registerLedgerTools(server);
    registerReconciliationTools(server);
    registerSavingsGoalTools(server);
    registerTransactionTools(server);
  },
  {
    serverInfo: { name: "personal-budget", version: "1.0.0" },
  },
);

const authHandler = withMcpAuth(handler, verifyToken, { required: true });

export { authHandler as DELETE, authHandler as GET, authHandler as POST };
