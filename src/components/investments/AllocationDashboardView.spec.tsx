import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { makeInvestmentAccount } from "@/lib/reconciliation/fixtures";

import { AllocationDashboardView } from "./AllocationDashboardView";
import { TARGET_ALLOCATION_COPY } from "./copy";

afterEach(cleanup);

describe("AllocationDashboardView — empty state", () => {
  it("renders the card title", () => {
    const { getByText } = render(<AllocationDashboardView accounts={[]} />);
    expect(getByText(TARGET_ALLOCATION_COPY.title)).toBeDefined();
  });

  it("renders the empty state message when no accounts provided", () => {
    const { getByText } = render(<AllocationDashboardView accounts={[]} />);
    expect(
      getByText(TARGET_ALLOCATION_COPY.noAccountsConfigured),
    ).toBeDefined();
  });
});

describe("AllocationDashboardView — accounts", () => {
  it("renders each account name", () => {
    const accounts = [
      makeInvestmentAccount({ id: "a", name: "Stocks" }),
      makeInvestmentAccount({ id: "b", name: "Bonds" }),
    ];
    const { getByText } = render(
      <AllocationDashboardView accounts={accounts} />,
    );
    expect(getByText("Bonds")).toBeDefined();
  });

  it("renders each account's target percent", () => {
    const accounts = [makeInvestmentAccount({ targetPercent: 70 })];
    const { getByText } = render(
      <AllocationDashboardView accounts={accounts} />,
    );
    expect(getByText("70%")).toBeDefined();
  });

  it("does not render the stored current percent", () => {
    const accounts = [
      makeInvestmentAccount({ currentPercent: 65, targetPercent: 70 }),
    ];
    const { queryByText } = render(
      <AllocationDashboardView accounts={accounts} />,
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
      <AllocationDashboardView accounts={accounts} />,
    );
    expect(getAllByRole("progressbar")).toHaveLength(3);
  });
});
