import Link from "next/link";

import { GOALS_LIST_COPY } from "@/components/goals/copy";
import { goalsHref } from "@/components/goals/goals-href";

export interface GoalsLedgerFilterNoticeProps {
  /** The ledger's name, unknown while ledgers load or once it is deleted. */
  ledgerName?: string;
}

/** Says the Goals page shows one ledger's goals, with a way back to all. */
export function GoalsLedgerFilterNotice({
  ledgerName,
}: GoalsLedgerFilterNoticeProps) {
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md bg-muted/50 px-4 py-2 text-sm">
      <span>
        {ledgerName === undefined
          ? GOALS_LIST_COPY.filterNoticeUnnamed
          : GOALS_LIST_COPY.filterNotice(ledgerName)}
      </span>
      <Link
        href={goalsHref()}
        className="font-medium text-primary hover:underline"
      >
        {GOALS_LIST_COPY.filterClearLink}
      </Link>
    </p>
  );
}
