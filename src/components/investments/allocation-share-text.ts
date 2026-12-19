import { TARGET_ALLOCATION_COPY } from "@/components/investments/copy";
import type { CurrentShare } from "@/lib/reconciliation/current-allocation";

export interface AllocationShareTextOptions {
  /** False when the shares cover only some holdings. */
  compareWithTarget: boolean;
  /** The month the shares come from, written out; undefined without one. */
  month: string | undefined;
  /** Undefined when the holding had no balance saved for the month. */
  share: CurrentShare | undefined;
}

/**
 * A holding's current share in words, against its target when the shares cover
 * every holding; undefined when no month has been saved.
 */
export function allocationShareText({
  compareWithTarget,
  month,
  share,
}: AllocationShareTextOptions): string | undefined {
  if (share === undefined) {
    return month === undefined
      ? undefined
      : TARGET_ALLOCATION_COPY.noBalance(month);
  }
  return compareWithTarget
    ? TARGET_ALLOCATION_COPY.current(share.percent, share.deviation)
    : TARGET_ALLOCATION_COPY.currentOnly(share.percent);
}
