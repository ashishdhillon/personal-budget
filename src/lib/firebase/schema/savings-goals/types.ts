import type { CalendarDay } from "@/lib/calendar-day";
import type { SavingsGoalKind } from "@/lib/firebase/schema/savings-goals/firebase";

/** Money spent on a goal: one piece of paying for it. */
export interface SavingsGoalPurchase {
  id: string;
  amount: number;
  /** The calendar day of the purchase, as `YYYY-MM-DD`. */
  date: string;
  /** The ledger expense that recorded the purchase, when there is one. */
  transactionId?: string;
}

/** A stretch of days a goal was closed before it was reopened. */
export interface SavingsGoalClosedPeriod {
  /** The calendar day it closed. */
  closedAt: CalendarDay;
  /** The calendar day it reopened: it is open again from this day. */
  reopenedAt: CalendarDay;
}

/** The settings that steer a goal's funding. */
export interface SavingsGoalSettings {
  priority: number;
  targetAmount: number;
}

/**
 * A savings goal as stored. Its funding is not stored: it is derived by
 * replaying its ledger (see `FundedSavingsGoal`).
 */
export interface BudgetLedgerSavingsGoal {
  id: string;
  ledgerId: string;
  name: string;
  targetAmount: number;
  priority: number;
  /**
   * The calendar day the goal was created (or moved to this ledger). It takes
   * funding only from that day on. Absent on goals saved before it existed,
   * which count as open from the ledger's start.
   */
  createdAt?: CalendarDay;
  /**
   * The settings in force before each change, keyed by the calendar day the
   * change took effect: a change applies only from its day on (see
   * `goalSettingsOn`). Absent until the goal's settings first change.
   */
  priorSettings?: Record<CalendarDay, SavingsGoalSettings>;
  /** Earlier closings that were reopened, oldest first. */
  closedPeriods: SavingsGoalClosedPeriod[];
  /** Purchases made towards the goal, oldest first. */
  purchases: SavingsGoalPurchase[];
  kind: SavingsGoalKind;
  /**
   * The calendar day the goal closed, as `YYYY-MM-DD`; absent while it is
   * open. A closed goal keeps its purchases but takes no part in funding, and
   * its `priority` is no longer meaningful.
   */
  closedAt?: string;
  /**
   * The calendar day the goal was deleted. A deleted goal is kept, closed and
   * hidden from every read the app shows, so the funding it held before that
   * day stays as it was (see `isGoalDeleted`).
   */
  deletedAt?: CalendarDay;
  /**
   * On the record a goal leaves behind when it moves to another ledger: the
   * goal's own id, which this ledger's transactions from before the move
   * still name. Between its `createdAt` and `deletedAt`, those transactions
   * belong to this record (`ledgerEventDays`).
   */
  movedGoalId?: string;
  /**
   * On a goal moved to this ledger: the `transferId` of the transfer in that
   * brought its funding. The record it leaves behind if it moves on keeps
   * it, so each transfer in naming the goal belongs to the record that
   * arrived with it, even when the goal comes back the same day
   * (`ledgerEventDays`).
   */
  arrivalTransferId?: string;
}

/**
 * A goal with its funding, derived by replaying its ledger
 * (`computeLedgerGoalFunding`).
 */
export interface FundedSavingsGoal extends BudgetLedgerSavingsGoal {
  /**
   * Everything set aside for the goal so far, including what has since been
   * spent on it. It can be less than its ledger purchases: what unassigned
   * money couldn't cover when a purchase went past the goal's funding is
   * owed, and later deposits repay it. See `computeGoalProgress` for the
   * derived figures.
   */
  fundedAmount: number;
  /**
   * What the replay found the goal still owes for ledger purchases its
   * funding didn't cover, 0 when it owes nothing. The replay is its only
   * source: a stored purchase follows its expense in a separate write, so the
   * two can briefly disagree.
   */
  owedAmount: number;
}
