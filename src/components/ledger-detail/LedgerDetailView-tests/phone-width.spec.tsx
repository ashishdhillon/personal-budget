import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { LEDGER_DETAIL_COPY } from "@/components/ledger-detail/copy";
import { LedgerDetailView } from "@/components/ledger-detail/LedgerDetailView";
import {
  baseProps,
  makeSimpleLedger,
  makeTransaction,
} from "@/components/ledger-detail/LedgerDetailView-tests/fixtures";

afterEach(cleanup);

// jsdom has no layout, so these pin the Tailwind classes that keep the
// header inside a 375px screen (#784).
function renderWithTransaction() {
  render(
    <LedgerDetailView
      {...baseProps}
      ledger={makeSimpleLedger()}
      transactions={[makeTransaction()]}
    />,
  );
}

/** The page's own heading; the transaction list repeats the name in a second h1. */
const pageHeading = () => screen.getAllByRole("heading", { level: 1 })[0];

describe("LedgerDetailView — phone width", () => {
  it("lets the header's actions wrap below the title", () => {
    renderWithTransaction();
    const header = pageHeading()?.parentElement?.parentElement;
    expect(header?.className).toContain("flex-wrap");
  });

  it("lets the header's buttons wrap among themselves", () => {
    renderWithTransaction();
    const actions = screen.getByRole("button", {
      name: LEDGER_DETAIL_COPY.addDepositButton,
    }).parentElement;
    expect(actions?.className).toContain("flex-wrap");
  });

  it("breaks a long ledger name in the heading", () => {
    renderWithTransaction();
    expect(pageHeading()?.className).toContain("wrap-anywhere");
  });

  it("breaks a long ledger name in the transaction list's heading", () => {
    renderWithTransaction();
    const listHeading = screen.getAllByRole("heading", { level: 1 })[1];
    expect(listHeading?.className).toContain("wrap-anywhere");
  });

  it("lets the transaction list's buttons wrap below its title", () => {
    renderWithTransaction();
    const listHeader = screen.getAllByRole("heading", { level: 1 })[1]
      ?.parentElement?.parentElement;
    expect(listHeader?.className).toContain("flex-wrap");
  });

  it("breaks a long ledger name in the breadcrumb", () => {
    renderWithTransaction();
    const crumb = screen.getByRole("navigation", { name: "breadcrumb" });
    expect(crumb.querySelector("span")?.className).toContain("wrap-anywhere");
  });
});
