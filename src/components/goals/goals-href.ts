/** The Goals page's search parameter that filters it to one ledger (#869). */
export const GOALS_LEDGER_PARAM = "ledger";

/** The Goals page, filtered to one ledger's goals when given its id. */
export function goalsHref(ledgerId?: string): string {
  return ledgerId === undefined
    ? "/goals"
    : `/goals?${new URLSearchParams({ [GOALS_LEDGER_PARAM]: ledgerId }).toString()}`;
}
