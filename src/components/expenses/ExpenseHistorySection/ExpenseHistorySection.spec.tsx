import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import type { ExpenseHistorySectionProps } from "@/components/expenses/ExpenseHistorySection/ExpenseHistorySection";
import { ExpenseHistorySection } from "@/components/expenses/ExpenseHistorySection/ExpenseHistorySection";
import { EXPENSE_HISTORY_SECTION_COPY as COPY } from "@/components/expenses/ExpenseHistorySection/ExpenseHistorySection.copy";
import { reconcileHref } from "@/components/reconcile/reconcile-href";
import { formatIsoMonthLong } from "@/lib/dates";
import type { ExpenseHistoryMonth } from "@/lib/reconciliation/expense-history";

afterEach(cleanup);

function renderView(overrides: Partial<ExpenseHistorySectionProps> = {}) {
  render(<ExpenseHistorySection history={undefined} {...overrides} />);
}

function renderMonths(...months: ExpenseHistoryMonth[]) {
  renderView({ history: { average: 131.5, months } });
}

const november = { amount: 1234.5, estimated: false, month: "2026-11" };
const october = { estimated: false, month: "2026-10" };

function rowTexts() {
  return screen.getAllByRole("listitem").map((row) => row.textContent);
}

describe("ExpenseHistorySection — months", () => {
  it("shows each month with its amount", () => {
    renderMonths(november);
    expect(rowTexts()).toEqual(["November 2026$1,234.50"]);
  });

  it("shows a dash for a month with no amount", () => {
    renderMonths(november, october);
    expect(rowTexts()[1]).toBe(
      `October 2026${COPY.noAmount}${COPY.noAmountLabel}`,
    );
  });

  it.each([
    ["marks an estimated", true, 1],
    ["doesn't mark an entered", false, 0],
  ])("%s amount", (_name, estimated, count) => {
    renderMonths({ ...november, estimated });
    expect(
      screen.queryAllByRole("button", {
        name: `${COPY.estimatedMarker} ${COPY.estimatedHint}`,
      }),
    ).toHaveLength(count);
  });

  it.each([
    ["hints at a month's old", "Power", 1],
    ["shows no hint for an unchanged", undefined, 0],
  ])("%s name", (_name, recordedName, count) => {
    renderMonths({ ...november, recordedName });
    expect(
      screen.queryAllByRole("button", { name: COPY.recordedAs("Power") }),
    ).toHaveLength(count);
  });

  it.each([
    ["a month with an amount", november],
    ["a month without one", october],
  ])("links %s to its reconciliation", (_name, { month }) => {
    renderMonths(november, october);
    expect(
      screen
        .getByRole("link", { name: formatIsoMonthLong(month) })
        .getAttribute("href"),
    ).toBe(reconcileHref(month));
  });
});

describe("ExpenseHistorySection — average", () => {
  it.each([
    ["plainly", false, COPY.average],
    ["as leaving out estimates", true, COPY.averageWithoutEstimates],
  ])("labels it %s", (_name, estimated, label) => {
    renderMonths(november, { ...november, estimated, month: "2026-10" });
    expect(screen.getByText(label).parentElement?.textContent).toBe(
      `${label}$131.50`,
    );
  });

  it("is left out when there is none", () => {
    renderView({ history: { months: [{ ...november, estimated: true }] } });
    expect(screen.queryByText(COPY.averageWithoutEstimates)).toBeNull();
  });
});

describe("ExpenseHistorySection — states", () => {
  it("says it is loading until the history loads", () => {
    renderView();
    expect(screen.getByText(COPY.loading)).toBeDefined();
  });

  it("shows an error when the load failed", () => {
    renderView({ hasError: true });
    expect(screen.getByRole("alert").textContent).toBe(COPY.loadError);
  });

  it("says so when no month has an amount", () => {
    renderView({ history: { months: [october] } });
    expect(screen.getByText(COPY.empty)).toBeDefined();
  });

  it("says why an expense charged to a card has no history", () => {
    renderView({
      isChargedToCard: true,
      history: { months: [october] },
    });
    expect(screen.getByText(COPY.chargedToCard)).toBeDefined();
  });
});
