import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DashboardCard } from "@/components/dashboard/DashboardCard";
import { DASHBOARD_CARD_COPY } from "@/components/dashboard/DashboardCard/DashboardCard.copy";

afterEach(cleanup);

const FIGURE = "$1,234.00";

describe("DashboardCard", () => {
  it("links its title to the area's page", () => {
    render(<DashboardCard href="/goals" status="ready" title="Goals" />);
    expect(
      screen.getByRole("link", { name: "Goals" }).getAttribute("href"),
    ).toBe("/goals");
  });

  it("shows its figure once ready", () => {
    render(
      <DashboardCard
        figure={FIGURE}
        href="/ledgers"
        status="ready"
        title="Ledgers"
      />,
    );
    expect(screen.getByText(FIGURE)).toBeDefined();
  });

  it("holds its figure back while loading", () => {
    render(
      <DashboardCard
        figure={FIGURE}
        href="/ledgers"
        status="loading"
        title="Ledgers"
      />,
    );
    expect(screen.queryByText(FIGURE)).toBeNull();
  });

  it("says the figures couldn't load instead of showing one", () => {
    render(
      <DashboardCard
        figure={FIGURE}
        href="/ledgers"
        status="error"
        title="Ledgers"
      />,
    );
    expect(screen.getByRole("alert").textContent).toBe(
      DASHBOARD_CARD_COPY.loadError("Ledgers"),
    );
    expect(screen.queryByText(FIGURE)).toBeNull();
  });

  it("notes figures that may be out of date", () => {
    render(
      <DashboardCard
        figure={FIGURE}
        href="/ledgers"
        isOutOfDate
        status="ready"
        title="Ledgers"
      />,
    );
    expect(screen.getByText(DASHBOARD_CARD_COPY.outOfDate)).toBeDefined();
  });
});
