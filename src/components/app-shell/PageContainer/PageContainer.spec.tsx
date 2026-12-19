import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PageContainer } from "@/components/app-shell/PageContainer";

afterEach(cleanup);

// happy-dom has no layout, so these pin the Tailwind classes. The layout
// stories measure the real column.
describe("PageContainer", () => {
  it("centres its content in a column of limited width", () => {
    render(<PageContainer>Content</PageContainer>);
    const { classList } = screen.getByText("Content");
    expect(
      ["mx-auto", "w-full", "max-w-5xl"].map((c) => classList.contains(c)),
    ).toEqual([true, true, true]);
  });

  it("keeps its width when a page passes another", () => {
    render(<PageContainer className="max-w-sm">Content</PageContainer>);
    expect(screen.getByText("Content").className).not.toContain("max-w-sm");
  });

  it("adds the page's own layout classes", () => {
    render(<PageContainer className="flex gap-6">Content</PageContainer>);
    expect(screen.getByText("Content").className).toContain("flex gap-6");
  });
});
