import type { CalendarDay } from "@/lib/calendar-day";
import type { SavingsGoalSettings } from "@/lib/firebase/schema/savings-goals";
import { settingsInForceOn, withPriorSettings } from "@/lib/settings-history";

/** A goal, stored or not, with the settings that steer its funding. */
interface GoalWithSettings extends SavingsGoalSettings {
  priorSettings?: Record<CalendarDay, SavingsGoalSettings>;
}

/**
 * The goal's funding settings in force on `day`. A goal's current settings
 * apply from the day they were set; `priorSettings` keeps, under the day of
 * each change, the settings in force before it.
 */
export function goalSettingsOn(
  goal: GoalWithSettings,
  day: CalendarDay,
): SavingsGoalSettings {
  return settingsInForceOn(
    { priority: goal.priority, targetAmount: goal.targetAmount },
    goal.priorSettings,
    day,
  );
}

/**
 * The goal as `after` says, recording in its `priorSettings` the settings
 * `before` had if `after` changes them on `day`. Changes take effect from
 * that day on and never rewrite funding before it; several changes on one
 * day keep the settings from before the first. Every write of a goal's
 * settings goes through this.
 */
export function withSettingsRecorded<T extends GoalWithSettings>(
  before: GoalWithSettings | undefined,
  after: T,
  day: CalendarDay,
): T & Pick<GoalWithSettings, "priorSettings"> {
  if (
    before === undefined ||
    (before.priority === after.priority &&
      before.targetAmount === after.targetAmount)
  ) {
    return after;
  }
  return {
    ...after,
    priorSettings: withPriorSettings(
      after.priorSettings,
      { priority: before.priority, targetAmount: before.targetAmount },
      day,
    ),
  };
}
