import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  MISSING_INPUTS_CARD_COPY,
  RECOMMENDATION_CARD_COPY,
} from "@/components/investments/copy";
import { MissingInputsCard } from "@/components/investments/MissingInputsCard";

afterEach(cleanup);

describe("MissingInputsCard", () => {
  it.each([
    ["balances", "/reconcile"],
    ["cashAccounts", "/accounts"],
  ] as const)("links %s to %s", (missing, href) => {
    render(
      <MissingInputsCard buysTotal={450} missing={missing} sellsTotal={120} />,
    );
    const title = screen.getByText(MISSING_INPUTS_CARD_COPY[missing].title);
    expect(title.closest("a")?.getAttribute("href")).toBe(href);
  });

  it("asks for a holding without leaving the page", () => {
    render(
      <MissingInputsCard buysTotal={450} missing="holdings" sellsTotal={120} />,
    );
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("still shows the ledgers' buys and sells", () => {
    render(
      <MissingInputsCard buysTotal={450} missing="balances" sellsTotal={120} />,
    );
    expect(
      screen.getByText(
        RECOMMENDATION_CARD_COPY.buysAndSells("$450.00", "$120.00"),
      ),
    ).toBeDefined();
  });
});
