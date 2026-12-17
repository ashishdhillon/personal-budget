import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LedgerList } from "@/components/ledgers/LedgerList";

afterEach(cleanup);

// happy-dom has no layout, so these pin the Tailwind classes that let the
// table scroll inside its card instead of being cut off (#739). The
// LedgerList Layout story measures the real layout.
function renderTable() {
  render(
    <LedgerList
      ledgers={[
        {
          id: "ledger-1",
          name: "Rainy Day",
          cashCap: 500,
          cashBalance: 120,
          investmentBalance: 30,
          goalsCount: 1,
        },
      ]}
      isLoading={false}
      onNewLedger={vi.fn()}
      onEditLedger={vi.fn().mockResolvedValue(undefined)}
      onDeleteLedger={vi.fn()}
    />,
  );
  return screen.getByRole("table");
}

describe("LedgerList — table scrolling", () => {
  it("scrolls the table inside its own box", () => {
    expect(renderTable().parentElement?.className).toContain("overflow-x-auto");
  });

  it("keeps the table's positioned content inside its box", () => {
    expect(renderTable().parentElement?.className).toContain("relative");
  });
});
