import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

import type { FundedSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import { computeGoalProgress } from "@/lib/goal-progress";
import { ledgerIdSchema } from "@/lib/ledgers/schema";
import * as savingsGoals from "@/server/data/savings-goals";
import { defineTool } from "@/server/mcp/define-tool";
import { GOALS_READ } from "@/server/mcp/scopes";

const listSchema = z.object({ ledgerId: ledgerIdSchema });
const getSchema = z.object({ ledgerId: ledgerIdSchema, id: ledgerIdSchema });

// `fundedAmount` is derived by replaying the ledger, as the app does, and
// counts money already spent on the goal, so each goal also carries the
// figures the app shows: spent, currently funded, left to fund, the
// remaining target (target less spent, negative once spending passes it), how
// far it is over target, what it owes for purchases beyond its funding, its
// funded percentage, whether it is fully spent, and its standing (funding,
// funded, owed or overspent).
function withProgress(goal: FundedSavingsGoal) {
  return { ...goal, progress: computeGoalProgress(goal) };
}

const listSavingsGoalsTool = defineTool({
  name: "list_savings_goals",
  title: "List savings goals",
  description:
    "List all savings goals for a budget ledger, open and closed, with each goal's kind (single- or multi-purchase), its closing day if closed, its purchases and its spent, currently funded, left-to-fund, remaining-target, over-target and owed (spent ahead of its funding) figures, its funded percentage, whether it is fully spent, and its standing: funding, funded, owed while its ledger purchases are ahead of its funding and later deposits are filling it, or overspent once its purchases pass its target, whether or not it is still owed.",
  inputSchema: listSchema,
  scopes: [GOALS_READ],
  handler: async (ctx, { ledgerId }) =>
    (await savingsGoals.listFundedSavingsGoals(ctx.uid, ledgerId)).map(
      withProgress,
    ),
});

const getSavingsGoalTool = defineTool({
  name: "get_savings_goal",
  title: "Get savings goal",
  description:
    "Get a single savings goal from a budget ledger by its id, with its kind (single- or multi-purchase), its closing day if closed, its purchases and its spent, currently funded, left-to-fund, remaining-target, over-target and owed (spent ahead of its funding) figures, its funded percentage, whether it is fully spent, and its standing: funding, funded, owed while its ledger purchases are ahead of its funding and later deposits are filling it, or overspent once its purchases pass its target, whether or not it is still owed.",
  inputSchema: getSchema,
  scopes: [GOALS_READ],
  handler: async (ctx, { ledgerId, id }) => {
    const goal = await savingsGoals.getFundedSavingsGoal(ctx.uid, ledgerId, id);
    return goal === undefined ? undefined : withProgress(goal);
  },
});

const savingsGoalTools = [getSavingsGoalTool, listSavingsGoalsTool];

export function registerSavingsGoalTools(server: McpServer): void {
  for (const register of savingsGoalTools) {
    register(server);
  }
}
