import type { InvestmentAccount } from "@/lib/firebase/schema/investments";

/** The holding balances saved on Reconcile for a month. */
export interface HoldingSnapshot {
  /** Entered holding balances, keyed by `InvestmentAccount` id. */
  holdingBalances: Record<string, number>;
  /** `YYYY-MM` */
  month: string;
}

/** A holding's share of the invested balance in the snapshot's month. */
export interface CurrentShare {
  /** Percentage points above (positive) or below (negative) its target. */
  deviation: number;
  /** Its share of the total invested balance, as a percentage. */
  percent: number;
}

export interface CurrentAllocation {
  /**
   * False when a holding has no balance saved for the month, so the shares
   * cover only some of today's holdings and can't be set against targets that
   * cover all of them.
   */
  complete: boolean;
  /** `YYYY-MM` the balances were saved for. */
  month: string;
  /**
   * Keyed by `InvestmentAccount` id. A holding with no balance saved for the
   * month, such as one added since, has no entry.
   */
  shares: Record<string, CurrentShare>;
}

const roundTenth = (value: number) => Math.round(value * 10) / 10;

const holds = (snapshot: HoldingSnapshot, account: InvestmentAccount) =>
  snapshot.holdingBalances[account.id] !== undefined;

// A month whose balances for today's holdings total nothing has no shares.
const holdsAnything = (
  snapshot: HoldingSnapshot,
  accounts: InvestmentAccount[],
) =>
  accounts.reduce((sum, a) => sum + (snapshot.holdingBalances[a.id] ?? 0), 0) >
  0;

/**
 * The saved month to take today's holdings' current shares from: the latest
 * one with a balance for every one of them, or else the latest with a balance
 * for any of them, such as when a holding has been added since. A later month
 * saved with only some balances entered doesn't hide an earlier complete one,
 * and a month whose balances for today's holdings total nothing is passed over.
 */
export function pickHoldingSnapshot(
  snapshots: HoldingSnapshot[],
  accounts: InvestmentAccount[],
): HoldingSnapshot | undefined {
  const latestFirst = snapshots
    .filter((s) => holdsAnything(s, accounts))
    .toSorted((a, b) => b.month.localeCompare(a.month));
  return (
    latestFirst.find((s) => accounts.every((a) => holds(s, a))) ??
    latestFirst.find((s) => accounts.some((a) => holds(s, a)))
  );
}

/**
 * Each holding's share of the invested balance, from the balances saved for a
 * month. Only today's holdings count: a balance saved for a holding deleted
 * since is left out of the total, so today's holdings' shares add up to 100%.
 * A holding with no balance that month gets no share. Undefined when there is
 * no snapshot or today's holdings held nothing in it, since there are then no
 * shares to work out.
 */
export function computeCurrentAllocation(
  accounts: InvestmentAccount[],
  snapshot: HoldingSnapshot | undefined,
): CurrentAllocation | undefined {
  if (snapshot === undefined) return undefined;
  const held = accounts.flatMap((account) => {
    const balance = snapshot.holdingBalances[account.id];
    return balance === undefined ? [] : [{ account, balance }];
  });
  const total = held.reduce((sum, { balance }) => sum + balance, 0);
  if (total <= 0) return undefined;
  return {
    complete: held.length === accounts.length,
    month: snapshot.month,
    shares: Object.fromEntries(
      held.map(({ account, balance }) => {
        // The deviation is taken from the rounded share, so the figures shown
        // side by side add up.
        const percent = roundTenth((balance / total) * 100);
        return [
          account.id,
          { deviation: roundTenth(percent - account.targetPercent), percent },
        ];
      }),
    ),
  };
}
