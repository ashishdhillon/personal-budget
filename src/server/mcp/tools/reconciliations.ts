import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

import { isIsoMonth } from "@/lib/dates";
import { readExpenseHistory } from "@/server/data/expense-history";
import { readReconciliationMonth } from "@/server/data/read-month";
import { defineTool } from "@/server/mcp/define-tool";
import { RECONCILIATIONS_READ } from "@/server/mcp/scopes";

const MALFORMED_MONTH = "month must be YYYY-MM";

const monthSchema = z.object({
  month: z
    .string()
    .refine(isIsoMonth, MALFORMED_MONTH)
    .describe("The month to read, as YYYY-MM."),
});

const getReconciliationTool = defineTool({
  name: "get_reconciliation",
  title: "Get reconciliation",
  description:
    "Get a month's reconciliation, as the Reconcile page shows it. reconciliation holds the inputs entered for the month (account, card, holding and expense amounts by id, and alreadyInvestedThisMonth, absent meaning 0), or null if nothing was entered. A fixed expense is never entered: it always counts at its own amount and is never estimated. A card with a statementBalance but no totalBalance counts its total as the statement balance, unless outcome.missingCardIds lists it. Once the month has closed, reconciliation.closed is its fixed snapshot: each row with its name at close, every counted expense at its counted amount (estimated: true when it was counted at its expected amount), the posture and the outcome; a closed month never changes. reconciliation.closedUnreadable is true instead when the month closed but its snapshot can't be read. outcome is the recommendation: worked out with today's setup while the month is open, as it closed after. It is absent, with posture, for a month that has ended without a readable snapshot (nothing was entered, or it couldn't close), as the Reconcile page shows none. posture is the investment posture the outcome is worked out under. outcome.estimatedExpenseIds lists the expenses counted at their expected amount because none was entered; outcome.holdingsNeeded is true when the ledgers hold investment money but no holdings are set up; outcome.result is absent until every account and holding balance and every card's statement balance is entered. If a second text block names records that couldn't be read, outcome.result may be wrong unless reconciliation.closed is present, so don't rely on it: the Reconcile page gives no recommendation while a holding can't be read. A key naming another month (reconciliations/YYYY-MM) doesn't affect this one. hasEnded says the month has ended everywhere (at 12:00 UTC on the next month's 1st); an ended month is read-only.",
  inputSchema: monthSchema,
  scopes: [RECONCILIATIONS_READ],
  handler: async (ctx, { month }) => {
    const read = await readReconciliationMonth(ctx.uid, month, new Date());
    if (!read) {
      throw new Error(MALFORMED_MONTH);
    }
    return read;
  },
});

const expenseHistorySchema = z.object({
  id: z
    .string()
    .min(1)
    .describe(
      "The recurring expense's id. To find it by name, read a recent closed month with get_reconciliation and match the name in reconciliation.closed.expenses, which is the name it had then. An expense deleted since has no history.",
    ),
  month: z
    .string()
    .refine(isIsoMonth, MALFORMED_MONTH)
    .describe("The last month of the history, as YYYY-MM."),
});

const getExpenseHistoryTool = defineTool({
  name: "get_expense_history",
  title: "Get expense history",
  description:
    "Get what a recurring expense cost in each of the 12 months ending with month, from those months' reconciliations, as the expense's page, /expenses/{id}, shows it (the page ends with last month). months lists them newest first. amount is what the month counted; it is absent when the month has no reconciliation or didn't count the expense, such as one charged to a credit card. estimated is true when no amount was entered, so the month counted the expected amount. recordedName is the expense's name in that month when it differs from today's. average is the mean of the amounts that weren't estimated, absent if there are none. expense is the expense as it is set up today.",
  inputSchema: expenseHistorySchema,
  scopes: [RECONCILIATIONS_READ],
  handler: async (ctx, { id, month }) => {
    const read = await readExpenseHistory(ctx.uid, id, month, new Date());
    if (!read) {
      throw new Error(`Expense not found: ${id}`);
    }
    return read;
  },
});

const reconciliationTools = [getExpenseHistoryTool, getReconciliationTool];

export function registerReconciliationTools(server: McpServer): void {
  for (const register of reconciliationTools) {
    register(server);
  }
}
