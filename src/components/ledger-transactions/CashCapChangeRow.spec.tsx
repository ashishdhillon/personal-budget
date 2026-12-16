import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { CashCapChangeRow } from "@/components/ledger-transactions/CashCapChangeRow";
import { LEDGER_TRANSACTION_LIST_COPY } from "@/components/ledger-transactions/copy";
import type { CashCapChange } from "@/lib/ledgers/cash-cap";

const changed: CashCapChange = {
  day: "2026-03-05",
  kind: "changed",
  cashCap: 2000,
  previousCashCap: 250,
};

function renderRow(change: CashCapChange) {
  render(
    <table>
      <tbody>
        <CashCapChangeRow change={change} columnCount={6} />
      </tbody>
    </table>,
  );
}

afterEach(cleanup);

describe("CashCapChangeRow", () => {
  it("names the new cap when one cap replaces another", () => {
    renderRow(changed);
    expect(
      screen.getByText(
        LEDGER_TRANSACTION_LIST_COPY.cashCapChanged("$2,000.00"),
      ),
    ).toBeDefined();
  });

  it("says a cap was set when the ledger had none", () => {
    renderRow({ day: "2026-03-05", kind: "set", cashCap: 300 });
    expect(
      screen.getByText(LEDGER_TRANSACTION_LIST_COPY.cashCapSet("$300.00")),
    ).toBeDefined();
  });

  it("says the cap was removed", () => {
    renderRow({ day: "2026-03-05", kind: "removed", previousCashCap: 300 });
    expect(
      screen.getByText(LEDGER_TRANSACTION_LIST_COPY.cashCapRemoved),
    ).toBeDefined();
  });

  it("shows the day the change takes effect", () => {
    renderRow(changed);
    expect(screen.getByText("Mar 5, 2026")).toBeDefined();
  });

  it("labels the row with one header cell across every column", () => {
    renderRow(changed);
    expect(screen.getByRole("rowheader").getAttribute("colspan")).toBe("6");
  });

  it("keeps the day and the change apart when read aloud", () => {
    renderRow(changed);
    expect(screen.getByRole("rowheader").textContent).toContain("2026 ");
  });
});
