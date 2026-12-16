import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { HOLDING_SPLIT_COPY } from "@/components/investments/copy";
import { HoldingSplitView } from "@/components/investments/HoldingSplitView";
import { makeHoldingSplitRow } from "@/lib/reconciliation/fixtures";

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

  it("asks for targets when there is a buy that couldn't be split", () => {
    render(<HoldingSplitView isBuy rows={[]} />);
    expect(screen.getByText(HOLDING_SPLIT_COPY.noTargets)).toBeDefined();
  });
});
