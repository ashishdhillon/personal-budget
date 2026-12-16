import type { BudgetLedgerSavingsGoal } from "@/lib/firebase/schema/savings-goals";

type AllocationGoal = Pick<BudgetLedgerSavingsGoal, "id" | "priority">;

/** Higher priority (lower number) first, then by id, so ties always break the same way. */
function compareByPriority(a: AllocationGoal, b: AllocationGoal): number {
  if (a.priority !== b.priority) return a.priority - b.priority;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/**
 * Allocates a deposit amount across savings goals using Zipf-weighted
 * distribution. The goal with priority 1 receives the largest share (weight 1),
 * priority 2 receives half (weight 1/2), priority 3 receives a third (weight
 * 1/3), and so on. All weights are normalised so the shares sum to 1.
 *
 * The deposit amount is treated as an integer number of the smallest currency
 * unit (e.g. cents). Each goal gets the whole cents of its exact share; the
 * cents left over go one each to the goals with the largest fractional
 * remainders, ties going to the higher priority (then the lower id). So the
 * total always exactly equals `depositAmountCents`, and the same inputs always
 * give the same split: goal funding is derived by replaying the ledger, so it
 * must come out the same on every read.
 *
 * @param goals - The goals to allocate the deposit across. Order does not
 *   matter — shares are determined by each goal's `priority` field.
 * @param depositAmountCents - The total deposit in the smallest currency unit.
 * @returns A map from goal ID to the integer cents allocated to that goal.
 */
export function allocateDeposit(
  goals: AllocationGoal[],
  depositAmountCents: number,
): Record<string, number> {
  if (goals.length === 0) return {};

  const harmonic = goals.reduce((sum, g) => sum + 1 / g.priority, 0);

  const allocs = [...goals].sort(compareByPriority).map((g) => {
    const exact = (depositAmountCents * (1 / g.priority)) / harmonic;
    const floor = Math.floor(exact);
    return { goal: g, floor, frac: exact - floor };
  });

  const totalFloor = allocs.reduce((s, a) => s + a.floor, 0);
  const extraPennies = depositAmountCents - totalFloor;

  // A stable sort keeps priority order among equal remainders.
  const bonuses = new Set(
    [...allocs]
      .sort((a, b) => b.frac - a.frac)
      .slice(0, extraPennies)
      .map((a) => a.goal.id),
  );

  return Object.fromEntries(
    allocs.map((a) => [a.goal.id, a.floor + (bonuses.has(a.goal.id) ? 1 : 0)]),
  );
}
