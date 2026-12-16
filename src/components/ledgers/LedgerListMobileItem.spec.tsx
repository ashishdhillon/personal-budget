import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  LEDGER_LIST_MOBILE_ITEM_COPY,
  OVERSPENT_LABEL_COPY,
} from "@/components/ledgers/copy";
import { LedgerListMobileItem } from "@/components/ledgers/LedgerListMobileItem";
import type { Ledger } from "@/lib/types";

afterEach(cleanup);

function makeLedger(overrides: Partial<Ledger> = {}): Ledger {
  return {
    id: "ledger-1",
    name: "Dining Out",
    cashCap: 300,
    cashBalance: 120,
    investmentBalance: 0,
    goalsCount: 0,
    ...overrides,
  };
}

function renderItem(ledger: Ledger) {
  render(
    <ul>
      <LedgerListMobileItem ledger={ledger} />
    </ul>,
  );
}

describe("LedgerListMobileItem", () => {
  it("links to the ledger's page with one link for the whole item", () => {
    renderItem(makeLedger({ id: "ledger-7" }));
    expect(
      screen.getAllByRole("link").map((l) => l.getAttribute("href")),
    ).toEqual(["/ledgers/ledger-7"]);
  });

  it("shows the ledger's cash", () => {
    renderItem(makeLedger());
    expect(
      screen.getByText(LEDGER_LIST_MOBILE_ITEM_COPY.cash("$120.00")),
    ).toBeDefined();
  });

  it("labels an overspent ledger in words", () => {
    renderItem(makeLedger({ cashBalance: -42.5 }));
    expect(screen.getByText(OVERSPENT_LABEL_COPY.label)).toBeDefined();
  });

  it("shows an overspent total with its sign", () => {
    renderItem(makeLedger({ cashBalance: -42.5 }));
    expect(screen.getByText("-$42.50")).toBeDefined();
  });

  it("does not label a ledger that is not overspent", () => {
    renderItem(makeLedger());
    expect(screen.queryByText(OVERSPENT_LABEL_COPY.label)).toBeNull();
  });
});
