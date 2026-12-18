import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  UnreadableRecordsNotice,
  UnreadableRecordsNoticeView,
} from "@/components/app-shell/UnreadableRecordsNotice/UnreadableRecordsNotice";
import { UNREADABLE_RECORDS_COPY } from "@/components/app-shell/UnreadableRecordsNotice/UnreadableRecordsNotice.copy";
import {
  noteUnreadableRecords,
  reportUnreadableRecord,
  resetUnreadableRecords,
  unreadableRecordsGeneration,
  unreadableRecordsHeader,
} from "@/lib/firebase/unreadable-records";

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));

afterEach(() => {
  cleanup();
  resetUnreadableRecords();
  vi.restoreAllMocks();
});

describe("UnreadableRecordsNoticeView", () => {
  it("shows nothing when every record was read", () => {
    render(<UnreadableRecordsNoticeView count={0} />);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("says how many records couldn't be read", () => {
    render(<UnreadableRecordsNoticeView count={2} />);
    expect(screen.getByRole("alert").textContent).toContain(
      UNREADABLE_RECORDS_COPY.heading(2),
    );
  });
});

describe("UnreadableRecordsNotice", () => {
  it("appears once a record is reported unreadable", () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    render(<UnreadableRecordsNotice />);
    act(() => {
      reportUnreadableRecord("expense-1", new Error("bad shape"));
    });
    expect(screen.getByRole("alert").textContent).toContain(
      UNREADABLE_RECORDS_COPY.heading(1),
    );
  });

  it("appears once a response names a record the server couldn't read", () => {
    render(<UnreadableRecordsNotice />);
    act(() => {
      noteUnreadableRecords(
        unreadableRecordsHeader(new Set(["ledger-1"])),
        unreadableRecordsGeneration(),
      );
    });
    expect(screen.getByRole("alert").textContent).toContain(
      UNREADABLE_RECORDS_COPY.heading(1),
    );
  });
});
