import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GOAL_PURCHASE_FORM_COPY as COPY } from "./copy";
import { FinalPurchaseField } from "./FinalPurchaseField";

afterEach(cleanup);

describe("FinalPurchaseField", () => {
  it("explains that a final purchase closes the goal", () => {
    render(<FinalPurchaseField checked onCheckedChange={vi.fn()} />);
    expect(screen.getByText(COPY.finalPurchaseHint)).toBeDefined();
  });

  it("explains that any other purchase keeps the goal open", () => {
    render(<FinalPurchaseField checked={false} onCheckedChange={vi.fn()} />);
    expect(screen.getByText(COPY.partialPurchaseHint)).toBeDefined();
  });

  it("reports a change of choice", () => {
    const onCheckedChange = vi.fn();
    render(
      <FinalPurchaseField checked={false} onCheckedChange={onCheckedChange} />,
    );
    fireEvent.click(screen.getByLabelText(COPY.finalPurchaseLabel));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });
});
