import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { makeHoldingSplitRow } from "@/lib/reconciliation/fixtures";

import { HOLDING_SPLIT_COPY } from "./copy";
import { HoldingSplitView } from "./HoldingSplitView";

afterEach(cleanup);

describe("HoldingSplitView", () => {
  it("lists each account's share of the buy", () => {
    render(
      <HoldingSplitView
        rows={[makeHoldingSplitRow({ accountName: "Bonds", amount: 212.5 })]}
      />,
    );
    expect(screen.getByText("Bonds")).toBeDefined();
  });

  it("formats each amount as currency", () => {
    render(
      <HoldingSplitView rows={[makeHoldingSplitRow({ amount: 212.5 })]} />,
    );
    expect(screen.getByText("$212.50")).toBeDefined();
  });

  it("explains when there is no buy to split", () => {
    render(<HoldingSplitView rows={[]} />);
    expect(screen.getByText(HOLDING_SPLIT_COPY.noBuyThisMonth)).toBeDefined();
  });
});

describe("HoldingSplitView — without account balances", () => {
  it("links to Reconcile to enter balances", () => {
    render(<HoldingSplitView rows={undefined} />);
    const link = screen.getByText(HOLDING_SPLIT_COPY.needsBalances);
    expect(link.closest("a")?.getAttribute("href")).toBe("/reconcile");
  });
});
