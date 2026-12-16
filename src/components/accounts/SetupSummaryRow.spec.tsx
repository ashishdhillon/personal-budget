import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ACCOUNTS_PAGE_COPY } from "@/components/accounts/copy";
import { SetupSummaryRow } from "@/components/accounts/SetupSummaryRow";

afterEach(cleanup);

describe("SetupSummaryRow", () => {
  describe("renders the section label", () => {
    it("shows the label", () => {
      render(
        <SetupSummaryRow
          label="Accounts"
          count={3}
          sublabel="1 Short-term · 1 Reserve"
        />,
      );
      expect(screen.getByText("Accounts")).toBeDefined();
    });
  });

  describe("renders the configured count", () => {
    it("shows the count using the copy template", () => {
      render(
        <SetupSummaryRow
          label="Accounts"
          count={5}
          sublabel="1 Short-term · 1 Reserve"
        />,
      );
      expect(
        screen.getByText(ACCOUNTS_PAGE_COPY.configuredCount(5)),
      ).toBeDefined();
    });

    it("shows zero count using the copy template", () => {
      render(
        <SetupSummaryRow
          label="Accounts"
          count={0}
          sublabel="1 Short-term · 1 Reserve"
        />,
      );
      expect(
        screen.getByText(ACCOUNTS_PAGE_COPY.configuredCount(0)),
      ).toBeDefined();
    });
  });

  describe("renders the sublabel", () => {
    it("shows the sublabel text", () => {
      render(
        <SetupSummaryRow
          label="Accounts"
          count={0}
          sublabel="2 Short-term · 1 Reserve"
        />,
      );
      expect(screen.getByText("2 Short-term · 1 Reserve")).toBeDefined();
    });

    it("shows no line without a sublabel", () => {
      const { container } = render(
        <SetupSummaryRow label="Accounts" count={0} />,
      );
      expect(container.textContent).toBe(
        `Accounts${ACCOUNTS_PAGE_COPY.configuredCount(0)}`,
      );
    });
  });
});
