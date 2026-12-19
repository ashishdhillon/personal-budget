import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { LedgerDetailView } from "@/components/ledger-detail/LedgerDetailView";
import {
  baseProps,
  makeGoal,
  makeSimpleLedger,
  makeTransaction,
} from "@/components/ledger-detail/LedgerDetailView-tests/fixtures";

afterEach(cleanup);

// happy-dom has no layout, so these pin the Tailwind classes that let each
// table scroll inside its card instead of being cut off or widening the page
// (#798). The LedgerDetailView stories measure the real layout.
function renderTables() {
  render(
    <LedgerDetailView
      {...baseProps}
      ledger={makeSimpleLedger()}
      savingsGoals={[makeGoal()]}
      transactions={[makeTransaction()]}
    />,
  );
  return screen.getAllByRole("table");
}

describe("LedgerDetailView — table scrolling", () => {
  it("scrolls the transaction table inside its own box", () => {
    const [transactionTable] = renderTables();
    expect(transactionTable?.parentElement?.className).toContain(
      "overflow-x-auto",
    );
  });

  it("keeps the transaction table's screen-reader header inside its box", () => {
    const [transactionTable] = renderTables();
    expect(transactionTable?.parentElement?.className).toContain("relative");
  });

  it("pins the transactions' actions to the right edge of the box", () => {
    const [transactionTable] = renderTables();
    const actions = transactionTable?.querySelector("td:last-child");
    expect(actions?.className).toContain("sticky right-0");
  });

  it("scrolls the goals table inside its own box", () => {
    const [, goalsTable] = renderTables();
    expect(goalsTable?.parentElement?.className).toContain("overflow-x-auto");
  });

  it("keeps the goals table's positioned content inside its box", () => {
    const [, goalsTable] = renderTables();
    expect(goalsTable?.parentElement?.className).toContain("relative");
  });
});
