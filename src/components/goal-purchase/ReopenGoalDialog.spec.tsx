import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { REOPEN_GOAL_DIALOG_COPY as COPY } from "@/components/goal-purchase/copy";
import { ReopenGoalDialog } from "@/components/goal-purchase/ReopenGoalDialog";

afterEach(cleanup);

function renderDialog(onReopen = vi.fn()) {
  render(<ReopenGoalDialog purchaseAmount={145} onReopen={onReopen} />);
  fireEvent.click(screen.getByRole("button", { name: COPY.triggerButton }));
  return onReopen;
}

function confirm() {
  fireEvent.click(screen.getByRole("button", { name: COPY.confirmButton }));
}

describe("ReopenGoalDialog", () => {
  it("says how much purchase it will remove from the ledger", () => {
    renderDialog();
    expect(screen.getByText(COPY.description("$145.00"))).toBeDefined();
  });

  it("says the purchase's details are kept only on this page", () => {
    renderDialog();
    expect(screen.getByText(COPY.draftNote)).toBeDefined();
  });

  it("does nothing until confirmed", () => {
    const onReopen = renderDialog();
    expect(onReopen).not.toHaveBeenCalled();
  });

  it("reopens once confirmed", async () => {
    const onReopen = renderDialog();
    confirm();
    await waitFor(() => {
      expect(onReopen).toHaveBeenCalledOnce();
    });
  });

  it("shows an error when reopening fails", async () => {
    renderDialog(vi.fn().mockRejectedValue(new Error("boom")));
    confirm();
    expect((await screen.findByRole("alert")).textContent).toBe(
      COPY.submitError,
    );
  });
});
