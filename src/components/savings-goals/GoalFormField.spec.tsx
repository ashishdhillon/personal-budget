import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GoalFormField } from "@/components/savings-goals/GoalFormField";

afterEach(cleanup);

describe("GoalFormField", () => {
  it("reports what is typed", () => {
    const onValueChange = vi.fn();
    render(
      <GoalFormField
        id="goal-name"
        label="Name"
        value="Car"
        error={undefined}
        onValueChange={onValueChange}
      />,
    );
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Bike" },
    });
    expect(onValueChange).toHaveBeenCalledWith("Bike");
  });

  it("ties its error to the input", () => {
    render(
      <GoalFormField
        id="goal-name"
        label="Name"
        value=""
        error="Name is required."
        onValueChange={vi.fn()}
      />,
    );
    expect(screen.getByLabelText("Name").getAttribute("aria-describedby")).toBe(
      screen.getByRole("alert").id,
    );
  });
});
