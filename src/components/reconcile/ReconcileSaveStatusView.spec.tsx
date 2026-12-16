import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  ReconcileSaveStatusView,
  type ReconcileSaveStatusViewProps,
} from "@/components/reconcile/ReconcileSaveStatusView";
import { RECONCILE_SAVE_STATUS_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileSaveStatusView.copy";
import { dateTimeFormatter } from "@/lib/dates";

afterEach(cleanup);

function renderStatus(props: Partial<ReconcileSaveStatusViewProps> = {}) {
  render(<ReconcileSaveStatusView status="idle" {...props} />);
}

describe("ReconcileSaveStatusView", () => {
  it.each([
    ["saving", COPY.saving],
    ["saved", COPY.saved],
  ] as const)("announces when it is %s", (status, text) => {
    renderStatus({ status });
    expect(screen.getByRole("status").textContent).toBe(text);
  });

  it("announces nothing before anything is edited", () => {
    renderStatus();
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("keeps the announcement for screen readers only", () => {
    renderStatus({ status: "saved" });
    expect(screen.getByRole("status").className).toContain("sr-only");
  });

  it("says when the inputs were last updated", () => {
    const updatedAt = new Date("2026-12-10T18:00:00.000Z");
    renderStatus({ updatedAt });
    expect(
      screen.getByText(COPY.lastUpdated(dateTimeFormatter.format(updatedAt))),
    ).toBeDefined();
  });

  it("says when nothing has been entered", () => {
    renderStatus();
    expect(screen.getByText(COPY.notEntered)).toBeDefined();
  });
});
