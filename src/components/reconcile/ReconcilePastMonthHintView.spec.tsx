import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ReconcilePastMonthHintView } from "@/components/reconcile/ReconcilePastMonthHintView";
import { RECONCILE_PAST_MONTH_HINT_VIEW_COPY as COPY } from "@/components/reconcile/ReconcilePastMonthHintView.copy";

afterEach(cleanup);

describe("ReconcilePastMonthHintView", () => {
  it("shows last month's amount", () => {
    render(<ReconcilePastMonthHintView amount={1234.5} />);
    expect(screen.getByText(COPY.pastMonth("$1,234.50"))).toBeDefined();
  });

  it("shows nothing without a past amount", () => {
    const { container } = render(
      <ReconcilePastMonthHintView amount={undefined} />,
    );
    expect(container.textContent).toBe("");
  });
});
