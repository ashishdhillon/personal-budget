import type { CalendarDay } from "@/lib/calendar-day";
import type { BudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import { ledgerReflowRecipients } from "@/lib/goal-ledger-recipients";

/** Goal settings at `priority`, with a $1,000 target. */
export const at = (priority: number) => ({ priority, targetAmount: 1000 });

/**
 * The goals taking a share on `date`, best-ranked first, with goals sharing
 * a rank joined by "=". Every closed goal owes $1,000; the open ones have room.
 */
export function order(
  goals: BudgetLedgerSavingsGoal[],
  date: CalendarDay = "2026-04-01",
  closingToday: string[] = [],
): string[] {
  const closed = goals.filter((g) => g.closedAt !== undefined);
  const recipients = ledgerReflowRecipients(goals, date, closingToday, {
    funded: new Map(),
    spent: new Map(closed.map((g) => [g.id, 100_000])),
  });
  const ranks = [...new Set(recipients.map((r) => r.priority))].sort(
    (a, b) => a - b,
  );
  return ranks.map((rank) =>
    recipients
      .filter((r) => r.priority === rank)
      .map((r) => r.id)
      .join("="),
  );
}
