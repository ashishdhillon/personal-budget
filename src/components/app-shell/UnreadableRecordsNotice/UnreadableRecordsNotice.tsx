"use client";

import { TriangleAlert } from "lucide-react";
import { useSyncExternalStore } from "react";

import { UNREADABLE_RECORDS_COPY } from "@/components/app-shell/UnreadableRecordsNotice/UnreadableRecordsNotice.copy";
import {
  getUnreadableRecordCount,
  subscribeUnreadableRecords,
} from "@/lib/firebase/unreadable-records";

export interface UnreadableRecordsNoticeViewProps {
  count: number;
}

/** Tells the user that some stored records couldn't be read. */
export function UnreadableRecordsNoticeView({
  count,
}: UnreadableRecordsNoticeViewProps) {
  return (
    count > 0 && (
      <div className="mx-auto w-full max-w-6xl px-4 pt-4">
        <div
          role="alert"
          className="flex gap-2 rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm"
        >
          <TriangleAlert
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-destructive"
          />
          <div>
            <p className="font-medium">
              {UNREADABLE_RECORDS_COPY.heading(count)}
            </p>
            <p className="text-muted-foreground">
              {UNREADABLE_RECORDS_COPY.detail}
            </p>
          </div>
        </div>
      </div>
    )
  );
}

// Nothing is unreadable until the browser has read the user's data.
function countDuringSsr(): number {
  return 0;
}

/** Shows how many records this session couldn't read, if any. */
export function UnreadableRecordsNotice() {
  const count = useSyncExternalStore(
    subscribeUnreadableRecords,
    getUnreadableRecordCount,
    countDuringSsr,
  );
  return <UnreadableRecordsNoticeView count={count} />;
}
