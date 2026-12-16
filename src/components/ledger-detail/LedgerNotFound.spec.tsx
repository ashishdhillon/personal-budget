import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { LEDGER_NOT_FOUND_COPY } from "@/components/ledger-detail/copy";
import { LedgerNotFound } from "@/components/ledger-detail/LedgerNotFound";

afterEach(cleanup);

describe("LedgerNotFound", () => {
  it("says the ledger was not found", () => {
    render(<LedgerNotFound />);
    expect(
      screen.getByRole("heading", { name: LEDGER_NOT_FOUND_COPY.title }),
    ).toBeDefined();
  });

  it("links back to the Ledgers list", () => {
    render(<LedgerNotFound />);
    expect(
      screen
        .getByRole("link", { name: LEDGER_NOT_FOUND_COPY.backLink })
        .getAttribute("href"),
    ).toBe("/ledgers");
  });
});
