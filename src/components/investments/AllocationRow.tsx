"use client";

import { TARGET_ALLOCATION_COPY } from "@/components/investments/copy";
import { Bar } from "@/components/ui/bar";
import { Button } from "@/components/ui/button";
import type { InvestmentAccount } from "@/lib/firebase/schema/investments";
import type { CurrentShare } from "@/lib/reconciliation/current-allocation";

export interface AllocationRowProps {
  account: InvestmentAccount;
  /**
   * Whether to show how far the share is from the target: false when the
   * shares cover only some holdings.
   */
  compareWithTarget?: boolean;
  /**
   * The month the current shares come from, written out; undefined when there
   * are none, so the row shows its target only.
   */
  month: string | undefined;
  onDelete: (account: InvestmentAccount) => void;
  onEdit: (account: InvestmentAccount) => void;
  /** Undefined when the holding had no balance saved for the month. */
  share: CurrentShare | undefined;
}

/** A holding's target, and its current share when a month has been saved. */
export function AllocationRow({
  account,
  compareWithTarget = false,
  month,
  onDelete,
  onEdit,
  share,
}: AllocationRowProps) {
  const shareText =
    share === undefined
      ? month !== undefined && TARGET_ALLOCATION_COPY.noBalance(month)
      : compareWithTarget
        ? TARGET_ALLOCATION_COPY.current(share.percent, share.deviation)
        : TARGET_ALLOCATION_COPY.currentOnly(share.percent);

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="min-w-0 font-medium break-words">{account.name}</span>
        <div className="flex shrink-0 items-center gap-2">
          <span className="font-mono text-xs text-muted-foreground">
            {month === undefined
              ? `${String(account.targetPercent)}%`
              : TARGET_ALLOCATION_COPY.targetLabel(account.targetPercent)}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={TARGET_ALLOCATION_COPY.editLabel(account.name)}
            onClick={() => {
              onEdit(account);
            }}
          >
            {TARGET_ALLOCATION_COPY.editButton}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={TARGET_ALLOCATION_COPY.deleteLabel(account.name)}
            onClick={() => {
              onDelete(account);
            }}
          >
            {TARGET_ALLOCATION_COPY.deleteButton}
          </Button>
        </div>
      </div>
      {month === undefined ? (
        <Bar
          value={account.targetPercent}
          aria-label={TARGET_ALLOCATION_COPY.barLabel(account.name)}
        />
      ) : (
        <Bar
          value={share?.percent ?? 0}
          marker={account.targetPercent}
          aria-label={TARGET_ALLOCATION_COPY.currentBarLabel(account.name)}
        />
      )}
      {shareText !== false && (
        <p className="text-xs text-muted-foreground">{shareText}</p>
      )}
    </div>
  );
}
