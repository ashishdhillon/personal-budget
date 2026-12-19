import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PageBreadcrumb } from "@/components/breadcrumb/PageBreadcrumb/PageBreadcrumb";
import { PAGE_BREADCRUMB_COPY } from "@/components/breadcrumb/PageBreadcrumb/PageBreadcrumb.copy";

afterEach(cleanup);

const shop = { href: "/shop", label: "Shop" };
const widgets = { href: "/shop/widgets", label: "Widgets" };

const getNav = () =>
  screen.getByRole("navigation", { name: PAGE_BREADCRUMB_COPY.navLabel });

describe("PageBreadcrumb", () => {
  it("starts at the dashboard", () => {
    render(<PageBreadcrumb ancestors={[shop]} />);
    expect(
      screen
        .getByRole("link", { name: PAGE_BREADCRUMB_COPY.dashboard })
        .getAttribute("href"),
    ).toBe("/dashboard");
  });

  it("points the arrow at the nearest ancestor", () => {
    render(<PageBreadcrumb ancestors={[shop, widgets]} />);
    const arrow = screen.getByRole("link", {
      name: PAGE_BREADCRUMB_COPY.backLabel("Widgets"),
    });
    expect(arrow.getAttribute("href")).toBe("/shop/widgets");
  });

  it("links each ancestor by its own name", () => {
    render(<PageBreadcrumb ancestors={[shop, widgets]} />);
    expect(
      ["Shop", "Widgets"].map((name) =>
        screen.getByRole("link", { name }).getAttribute("href"),
      ),
    ).toEqual(["/shop", "/shop/widgets"]);
  });

  it("shows the crumbs in order, ending with the current page", () => {
    render(
      <PageBreadcrumb ancestors={[shop, widgets]} current="Blue Widget" />,
    );
    expect(getNav().textContent).toBe(
      `${PAGE_BREADCRUMB_COPY.dashboard} / Shop / Widgets / Blue Widget`,
    );
  });

  it("ends with the nearest ancestor when there is no current crumb", () => {
    render(<PageBreadcrumb ancestors={[shop, widgets]} />);
    expect(getNav().textContent).toBe(
      `${PAGE_BREADCRUMB_COPY.dashboard} / Shop / Widgets`,
    );
  });

  it("points a top-level page's arrow at the dashboard", () => {
    render(<PageBreadcrumb current="Shop" />);
    const arrow = screen.getByRole("link", {
      name: PAGE_BREADCRUMB_COPY.backLabel(PAGE_BREADCRUMB_COPY.dashboard),
    });
    expect(arrow.getAttribute("href")).toBe("/dashboard");
  });

  it("shows only the dashboard above a top-level page", () => {
    render(<PageBreadcrumb current="Shop" />);
    expect(getNav().textContent).toBe(
      `${PAGE_BREADCRUMB_COPY.dashboard} / Shop`,
    );
  });

  // jsdom has no layout, so this pins the class that keeps a long name
  // inside a 375px screen (#784).
  it("breaks a long current crumb", () => {
    render(<PageBreadcrumb ancestors={[widgets]} current="Blue Widget" />);
    expect(screen.getByText("Blue Widget").parentElement?.className).toContain(
      "wrap-anywhere",
    );
  });
});
