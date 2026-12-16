import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

import {
  createLedgerSchema,
  ledgerIdSchema,
  ledgerUpdateFields,
  updateLedgerSchema,
} from "@/lib/ledgers/schema";
import * as ledgers from "@/server/data/ledgers";
import { defineTool } from "@/server/mcp/define-tool";
import { LEDGERS_READ, LEDGERS_WRITE } from "@/server/mcp/scopes";

const idSchema = z.object({ id: ledgerIdSchema });
const updateSchema = z.object({ id: ledgerIdSchema, ...ledgerUpdateFields });

const listLedgersTool = defineTool({
  name: "list_ledgers",
  title: "List ledgers",
  description:
    "List all budget ledgers for the authenticated user, each with its computed cashBalance and investmentBalance (as get_ledger_balance returns them). Each ledger with transactions includes lastActivity: its most recent transaction's date (a YYYY-MM-DD calendar day) and signed amount (positive for a deposit, negative for an expense).",
  inputSchema: z.object({}),
  scopes: [LEDGERS_READ],
  handler: (ctx) => ledgers.listLedgers(ctx.uid),
});

const getLedgerTool = defineTool({
  name: "get_ledger",
  title: "Get ledger",
  description: "Get a single budget ledger by its id.",
  inputSchema: idSchema,
  scopes: [LEDGERS_READ],
  handler: (ctx, { id }) => ledgers.getLedger(ctx.uid, id),
});

const getLedgerBalanceTool = defineTool({
  name: "get_ledger_balance",
  title: "Get ledger balance",
  description:
    "Get a budget ledger's computed cash and investment balance by settling its transactions one day at a time (a day's deposits net against its expenses). cashBalance is negative when the ledger is overspent; investmentBalance is never negative.",
  inputSchema: idSchema,
  scopes: [LEDGERS_READ],
  handler: (ctx, { id }) => ledgers.getLedgerBalance(ctx.uid, id),
});

const createLedgerTool = defineTool({
  name: "create_ledger",
  title: "Create ledger",
  description: "Create a new budget ledger with a name and optional cash cap.",
  inputSchema: createLedgerSchema,
  scopes: [LEDGERS_WRITE],
  handler: (ctx, input) => ledgers.createLedger(ctx.uid, input),
});

const updateLedgerTool = defineTool({
  name: "update_ledger",
  title: "Update ledger",
  description:
    "Update a budget ledger's name and/or cash cap (null removes the cap). Changing cashCap requires changedOn, the user's today as a YYYY-MM-DD calendar day: the new cap applies from that day on, and earlier days keep the cap they had, so past cash and invested balances don't change.",
  inputSchema: updateSchema,
  scopes: [LEDGERS_WRITE],
  handler: async (ctx, { id, ...updates }) => {
    const validation = updateLedgerSchema.safeParse(updates);
    if (!validation.success) {
      throw new Error(
        validation.error.issues[0]?.message ??
          "At least one field must be provided",
      );
    }
    const existing = await ledgers.getLedger(ctx.uid, id);
    if (!existing) {
      throw new Error(`Ledger not found: ${id}`);
    }
    await ledgers.updateLedger(ctx.uid, id, validation.data);
    return ledgers.getLedger(ctx.uid, id);
  },
});

const deleteLedgerTool = defineTool({
  name: "delete_ledger",
  title: "Delete ledger",
  description:
    "Delete a budget ledger along with its transactions and savings goals.",
  inputSchema: idSchema,
  scopes: [LEDGERS_WRITE],
  handler: async (ctx, { id }) => {
    await ledgers.deleteLedger(ctx.uid, id);
    return { deleted: id };
  },
});

const ledgerTools = [
  createLedgerTool,
  deleteLedgerTool,
  getLedgerBalanceTool,
  getLedgerTool,
  listLedgersTool,
  updateLedgerTool,
];

export function registerLedgerTools(server: McpServer): void {
  for (const register of ledgerTools) {
    register(server);
  }
}
