import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CloseGoalDialog } from "@/components/goal-purchase/CloseGoalDialog";
import { CLOSE_GOAL_DIALOG_COPY as COPY } from "@/components/goal-purchase/copy";

afterEach(cleanup);

function openDialog() {
  fireEvent.click(screen.getByRole("button", { name: COPY.triggerButton }));
}

describe("CloseGoalDialog", () => {
  it("names the goal it will close", () => {
    render(
      <CloseGoalDialog
        goalName="Trip"
        owedAmount={0}
        unspentAmount={0}
        onClose={vi.fn()}
      />,
    );
    openDialog();
    expect(
      screen.getByText(COPY.description("Trip"), { exact: false }),
    ).toBeDefined();
  });

  it("says where its unspent funding goes", () => {
    render(
      <CloseGoalDialog
        goalName="Trip"
        owedAmount={0}
        unspentAmount={500}
        onClose={vi.fn()}
      />,
    );
    openDialog();
    expect(
      screen.getByText(COPY.releasedFunding("$500.00"), { exact: false }),
    ).toBeDefined();
  });

  it("mentions no funding when nothing is unspent", () => {
    render(
      <CloseGoalDialog
        goalName="Trip"
        owedAmount={0}
        unspentAmount={0}
        onClose={vi.fn()}
      />,
    );
    openDialog();
    expect(
      screen.queryByText(COPY.releasedFunding("$0.00"), { exact: false }),
    ).toBeNull();
  });

  it("says an owed goal is still repaid once closed", () => {
    render(
      <CloseGoalDialog
        goalName="Trip"
        owedAmount={250}
        unspentAmount={0}
        onClose={vi.fn()}
      />,
    );
    openDialog();
    expect(
      screen.getByText(COPY.owedFunding("$250.00"), { exact: false }),
    ).toBeDefined();
  });

  it("mentions no debt when nothing is owed", () => {
    render(
      <CloseGoalDialog
        goalName="Trip"
        owedAmount={0}
        unspentAmount={0}
        onClose={vi.fn()}
      />,
    );
    openDialog();
    expect(
      screen.queryByText(COPY.owedFunding("$0.00"), { exact: false }),
    ).toBeNull();
  });

  it("does nothing until confirmed", () => {
    const onClose = vi.fn();
    render(
      <CloseGoalDialog
        goalName="Trip"
        owedAmount={0}
        unspentAmount={0}
        onClose={onClose}
      />,
    );
    openDialog();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("closes the goal when confirmed", async () => {
    const onClose = vi.fn();
    render(
      <CloseGoalDialog
        goalName="Trip"
        owedAmount={0}
        unspentAmount={0}
        onClose={onClose}
      />,
    );
    openDialog();
    fireEvent.click(screen.getByRole("button", { name: COPY.confirmButton }));
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledOnce();
    });
  });

  it("shows an error when closing fails", async () => {
    const onClose = vi.fn().mockRejectedValue(new Error("boom"));
    render(
      <CloseGoalDialog
        goalName="Trip"
        owedAmount={0}
        unspentAmount={0}
        onClose={onClose}
      />,
    );
    openDialog();
    fireEvent.click(screen.getByRole("button", { name: COPY.confirmButton }));
    expect((await screen.findByRole("alert")).textContent).toBe(
      COPY.submitError,
    );
  });
});
