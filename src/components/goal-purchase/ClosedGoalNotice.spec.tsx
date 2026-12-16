import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ClosedGoalNotice } from "@/components/goal-purchase/ClosedGoalNotice";
import { CLOSED_GOAL_NOTICE_COPY as COPY } from "@/components/goal-purchase/copy";

afterEach(cleanup);

describe("ClosedGoalNotice", () => {
  it("says when the goal closed", () => {
    render(<ClosedGoalNotice closedAt="2026-02-20" onReopen={vi.fn()} />);
    expect(screen.getByText(COPY.closedOn("Feb 20, 2026"))).toBeDefined();
  });

  it("reopens the goal", async () => {
    const onReopen = vi.fn();
    render(<ClosedGoalNotice closedAt="2026-02-20" onReopen={onReopen} />);
    fireEvent.click(screen.getByRole("button", { name: COPY.reopenButton }));
    await waitFor(() => {
      expect(onReopen).toHaveBeenCalledOnce();
    });
  });

  it("shows an error when reopening fails", async () => {
    const onReopen = vi.fn().mockRejectedValue(new Error("boom"));
    render(<ClosedGoalNotice closedAt="2026-02-20" onReopen={onReopen} />);
    fireEvent.click(screen.getByRole("button", { name: COPY.reopenButton }));
    expect((await screen.findByRole("alert")).textContent).toBe(
      COPY.submitError,
    );
  });
});
