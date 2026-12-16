import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GoalKindField } from "@/components/savings-goals/GoalKindField";
import { GOAL_KIND_FIELD_COPY as COPY } from "@/components/savings-goals/GoalKindField.copy";

afterEach(cleanup);

describe("GoalKindField", () => {
  it("reports the chosen kind", () => {
    const onChange = vi.fn();
    render(<GoalKindField id="kind" value="single" onChange={onChange} />);
    fireEvent.change(screen.getByLabelText(COPY.label), {
      target: { value: "multi" },
    });
    expect(onChange).toHaveBeenCalledWith("multi");
  });

  it("explains a single-purchase goal", () => {
    render(<GoalKindField id="kind" value="single" onChange={vi.fn()} />);
    expect(screen.getByText(COPY.singleHint)).toBeDefined();
  });

  it("explains a multi-purchase goal", () => {
    render(<GoalKindField id="kind" value="multi" onChange={vi.fn()} />);
    expect(screen.getByText(COPY.multiHint)).toBeDefined();
  });

  it("offers single-purchase as unavailable when locked", () => {
    render(
      <GoalKindField id="kind" value="multi" onChange={vi.fn()} singleLocked />,
    );
    const option = screen.getByRole("option", { name: COPY.singleOption });
    expect(option.hasAttribute("disabled")).toBe(true);
  });

  it("says why single-purchase is unavailable", () => {
    render(
      <GoalKindField id="kind" value="multi" onChange={vi.fn()} singleLocked />,
    );
    expect(screen.getByText(COPY.singleLockedHint)).toBeDefined();
  });
});
