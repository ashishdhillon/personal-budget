import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AllocationDashboardView } from "@/components/investments/AllocationDashboardView";
import { TARGET_ALLOCATION_COPY } from "@/components/investments/copy";
import { makeInvestmentAccount } from "@/lib/reconciliation/fixtures";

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

describe("AllocationDashboardView — current allocation", () => {
  const stocks = makeInvestmentAccount({ id: "stocks", name: "Stocks" });
  const bonds = makeInvestmentAccount({ id: "bonds", name: "Bonds" });
  const shares = {
    bonds: { deviation: -7.5, percent: 32.5 },
    stocks: { deviation: 7.5, percent: 67.5 },
  };

  function renderCurrent(complete: boolean) {
    render(
      <AllocationDashboardView
        {...handlers}
        accounts={[stocks, bonds]}
        allocation={{ complete, month: "2026-10", shares }}
      />,
    );
  }

  it("titles the card as current against target", () => {
    renderCurrent(true);
    expect(
      screen.getByText(TARGET_ALLOCATION_COPY.titleWithCurrent),
    ).toBeDefined();
  });

  it("says which month the current shares come from", () => {
    renderCurrent(true);
    expect(
      screen.getByText(TARGET_ALLOCATION_COPY.currentSource("October 2026")),
    ).toBeDefined();
  });

  it("compares each share with its target", () => {
    renderCurrent(true);
    expect(
      screen.getByText(TARGET_ALLOCATION_COPY.current(67.5, 7.5)),
    ).toBeDefined();
  });

  it("explains shares that cover only some holdings", () => {
    renderCurrent(false);
    expect(
      screen.getByText(
        TARGET_ALLOCATION_COPY.currentSourcePartial("October 2026"),
      ),
    ).toBeDefined();
  });

  it("doesn't compare shares that cover only some holdings", () => {
    renderCurrent(false);
    expect(
      screen.queryByText(TARGET_ALLOCATION_COPY.current(67.5, 7.5)),
    ).toBeNull();
  });

  it("shows targets only without a saved month", () => {
    render(<AllocationDashboardView {...handlers} accounts={[stocks]} />);
    expect(screen.getByText(TARGET_ALLOCATION_COPY.title)).toBeDefined();
  });
});
