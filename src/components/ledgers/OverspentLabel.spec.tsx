import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { OVERSPENT_LABEL_COPY } from "@/components/ledgers/copy";
import { OverspentLabel } from "@/components/ledgers/OverspentLabel";

afterEach(cleanup);

describe("OverspentLabel", () => {
  it("says the ledger is overspent in words", () => {
    render(<OverspentLabel />);
    expect(screen.getByText(OVERSPENT_LABEL_COPY.label)).toBeDefined();
  });
});
