import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { makeInvestmentAccount } from "@/lib/reconciliation/fixtures";

import { AllocationDashboardView } from "./AllocationDashboardView";
import { TARGET_ALLOCATION_COPY } from "./copy";

afterEach(cleanup);

const handlers = { onAdd: vi.fn(), onDelete: vi.fn(), onEdit: vi.fn() };

describe("AllocationDashboardView — empty state", () => {
  it("renders the card title", () => {
    const { getByText } = render(
      <AllocationDashboardView {...handlers} accounts={[]} />,
    );
    expect(getByText(TARGET_ALLOCATION_COPY.title)).toBeDefined();
  });

  it("renders the empty state message when no accounts provided", () => {
    const { getByText } = render(
      <AllocationDashboardView {...handlers} accounts={[]} />,
    );
    expect(getByText(TARGET_ALLOCATION_COPY.noHoldings)).toBeDefined();
  });
});

describe("AllocationDashboardView — accounts", () => {
  it("renders each account name", () => {
    const accounts = [
      makeInvestmentAccount({ id: "a", name: "Stocks" }),
      makeInvestmentAccount({ id: "b", name: "Bonds" }),
    ];
    const { getByText } = render(
      <AllocationDashboardView {...handlers} accounts={accounts} />,
    );
    expect(getByText("Bonds")).toBeDefined();
  });

  it("renders each account's target percent", () => {
    const accounts = [makeInvestmentAccount({ targetPercent: 70 })];
    const { getByText } = render(
      <AllocationDashboardView {...handlers} accounts={accounts} />,
    );
    expect(getByText("70%")).toBeDefined();
  });

  it("does not render the stored current percent", () => {
    const accounts = [
      makeInvestmentAccount({ currentPercent: 65, targetPercent: 70 }),
    ];
    const { queryByText } = render(
      <AllocationDashboardView {...handlers} accounts={accounts} />,
    );
    expect(queryByText("65%")).toBeNull();
  });

  it("renders one target bar per account", () => {
    const accounts = [
      makeInvestmentAccount({ id: "a", name: "Stocks" }),
      makeInvestmentAccount({ id: "b", name: "Bonds" }),
      makeInvestmentAccount({ id: "c", name: "International" }),
    ];
    const { getAllByRole } = render(
      <AllocationDashboardView {...handlers} accounts={accounts} />,
    );
    expect(getAllByRole("progressbar")).toHaveLength(3);
  });
});

describe("AllocationDashboardView — actions", () => {
  const bonds = makeInvestmentAccount({ id: "bonds", name: "Bonds" });

  it("offers to add the first holding", () => {
    const onAdd = vi.fn();
    render(
      <AllocationDashboardView {...handlers} accounts={[]} onAdd={onAdd} />,
    );
    fireEvent.click(screen.getByText(TARGET_ALLOCATION_COPY.addButton));
    expect(onAdd).toHaveBeenCalledOnce();
  });

  it("edits the chosen holding", () => {
    const onEdit = vi.fn();
    render(
      <AllocationDashboardView
        {...handlers}
        accounts={[makeInvestmentAccount(), bonds]}
        onEdit={onEdit}
      />,
    );
    fireEvent.click(
      screen.getByLabelText(TARGET_ALLOCATION_COPY.editLabel("Bonds")),
    );
    expect(onEdit).toHaveBeenCalledWith(bonds);
  });

  it("deletes the chosen holding", () => {
    const onDelete = vi.fn();
    render(
      <AllocationDashboardView
        {...handlers}
        accounts={[makeInvestmentAccount(), bonds]}
        onDelete={onDelete}
      />,
    );
    fireEvent.click(
      screen.getByLabelText(TARGET_ALLOCATION_COPY.deleteLabel("Bonds")),
    );
    expect(onDelete).toHaveBeenCalledWith(bonds);
  });
});

describe("AllocationDashboardView — target total", () => {
  function renderTargets(targets: number[]) {
    render(
      <AllocationDashboardView
        {...handlers}
        accounts={targets.map((targetPercent, i) =>
          makeInvestmentAccount({ id: String(i), targetPercent }),
        )}
      />,
    );
  }

  it.each([
    { targets: [60, 25], total: 85 },
    { targets: [60, 60], total: 120 },
    { targets: [33.33, 33.33, 33.33], total: 99.99 },
  ])("says the targets total $total%", ({ targets, total }) => {
    renderTargets(targets);
    expect(
      screen.getByText(TARGET_ALLOCATION_COPY.totalNotFull(total)),
    ).toBeDefined();
  });

  it("says nothing when the targets total 100%", () => {
    renderTargets([60, 40]);
    expect(
      screen.queryByText(TARGET_ALLOCATION_COPY.totalNotFull(100)),
    ).toBeNull();
  });

  it("says nothing without holdings", () => {
    renderTargets([]);
    expect(
      screen.queryByText(TARGET_ALLOCATION_COPY.totalNotFull(0)),
    ).toBeNull();
  });
});
