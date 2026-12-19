import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PAGE_BREADCRUMB_COPY } from "@/components/breadcrumb/PageBreadcrumb";
import {
  LEDGER_DETAIL_COPY,
  LEDGER_NOT_FOUND_COPY,
} from "@/components/ledger-detail/copy";
import { LedgerNotFound } from "@/components/ledger-detail/LedgerNotFound";

afterEach(cleanup);

describe("LedgerNotFound", () => {
  it("says the ledger was not found", () => {
    render(<LedgerNotFound />);
    expect(
      screen.getByRole("heading", { name: LEDGER_NOT_FOUND_COPY.title }),
    ).toBeDefined();
  });

  // The breadcrumb's arrow and the button have the same name.
  it("links back to the Ledgers list", () => {
    render(<LedgerNotFound />);
    expect(
      screen
        .getAllByRole("link", { name: LEDGER_NOT_FOUND_COPY.backLink })
        .map((link) => link.getAttribute("href")),
    ).toEqual(["/ledgers", "/ledgers"]);
  });

  it("keeps the ledger page's breadcrumb", () => {
    render(<LedgerNotFound />);
    expect(
      screen.getByRole("navigation", { name: PAGE_BREADCRUMB_COPY.navLabel })
        .textContent,
    ).toBe(
      `${PAGE_BREADCRUMB_COPY.dashboard} / ${LEDGER_DETAIL_COPY.breadcrumbParent}`,
    );
  });
});
