import type { CalendarDay } from "@/lib/dates";

/**
 * A dated history of settings: under the day of each change, the settings in
 * force before it. The current settings apply from the latest change on.
 * Goals (`priorSettings` on a savings goal) and ledgers (`priorSettings` on a
 * budget ledger) both keep one, so a change to a setting applies only from
 * the day it is made and never rewrites figures before it.
 */
export type PriorSettings<S> = Record<CalendarDay, S>;

/**
 * The settings in force on `day`: the entry recorded under the first change
 * after `day`, or `current` when nothing changed after it. A change applies
 * from its own day on, that whole day included.
 */
export function settingsInForceOn<S>(
  current: S,
  prior: PriorSettings<S> | undefined,
  day: CalendarDay,
): S {
  return firstChangeFrom(current, prior, (changedOn) => changedOn > day);
}

/**
 * The settings in force at the end of the day before `day`: those of the last
 * day before it. A change on `day` itself does not count.
 */
export function settingsInForceBefore<S>(
  current: S,
  prior: PriorSettings<S> | undefined,
  day: CalendarDay,
): S {
  return firstChangeFrom(current, prior, (changedOn) => changedOn >= day);
}

function firstChangeFrom<S>(
  current: S,
  prior: PriorSettings<S> | undefined,
  isLater: (changedOn: CalendarDay) => boolean,
): S {
  const firstLater = Object.keys(prior ?? {})
    .filter(isLater)
    .sort()[0];
  return (
    (firstLater === undefined ? undefined : prior?.[firstLater]) ?? current
  );
}

/**
 * `prior` with `before` recorded as the settings in force until a change on
 * `day`. Several changes on one day keep the settings from before the first.
 */
export function withPriorSettings<S>(
  prior: PriorSettings<S> | undefined,
  before: S,
  day: CalendarDay,
): PriorSettings<S> {
  const history = prior ?? {};
  return { ...history, [day]: history[day] ?? before };
}
