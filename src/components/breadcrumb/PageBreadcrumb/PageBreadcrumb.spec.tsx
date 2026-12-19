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
    expect(getNav().textContent).toBe("Shop / Widgets / Blue Widget");
  });

  it("ends with the nearest ancestor when there is no current crumb", () => {
    render(<PageBreadcrumb ancestors={[shop, widgets]} />);
    expect(getNav().textContent).toBe("Shop / Widgets");
  });

  it("has no arrow on a page with nothing above it", () => {
    render(<PageBreadcrumb ancestors={[]} current="Shop" />);
    expect(screen.queryByRole("link")).toBeNull();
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
