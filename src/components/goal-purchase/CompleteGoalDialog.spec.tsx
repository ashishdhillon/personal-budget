import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CompleteGoalDialog } from "./CompleteGoalDialog";
import { COMPLETE_GOAL_DIALOG_COPY as COPY } from "./copy";

afterEach(cleanup);

function openDialog() {
  fireEvent.click(screen.getByRole("button", { name: COPY.triggerButton }));
}

describe("CompleteGoalDialog", () => {
  it("names the goal it will close", () => {
    render(<CompleteGoalDialog goalName="Trip" onComplete={vi.fn()} />);
    openDialog();
    expect(screen.getByText(COPY.description("Trip"))).toBeDefined();
  });

  it("does nothing until confirmed", () => {
    const onComplete = vi.fn();
    render(<CompleteGoalDialog goalName="Trip" onComplete={onComplete} />);
    openDialog();
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("completes the goal when confirmed", async () => {
    const onComplete = vi.fn();
    render(<CompleteGoalDialog goalName="Trip" onComplete={onComplete} />);
    openDialog();
    fireEvent.click(screen.getByRole("button", { name: COPY.confirmButton }));
    await waitFor(() => {
      expect(onComplete).toHaveBeenCalledOnce();
    });
  });

  it("shows an error when completing fails", async () => {
    const onComplete = vi.fn().mockRejectedValue(new Error("boom"));
    render(<CompleteGoalDialog goalName="Trip" onComplete={onComplete} />);
    openDialog();
    fireEvent.click(screen.getByRole("button", { name: COPY.confirmButton }));
    expect((await screen.findByRole("alert")).textContent).toBe(
      COPY.submitError,
    );
  });
});
