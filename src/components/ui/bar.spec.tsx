import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { Bar } from "./bar";

afterEach(cleanup);

describe("BarProps accepts an aria-label forwarded to the progressbar element", () => {
  it("renders a progressbar with the given aria-label", () => {
    render(
      <Bar value={50} aria-label="Cash cap usage for Everyday Spending" />,
    );
    const bar = screen.getByRole("progressbar", {
      name: "Cash cap usage for Everyday Spending",
    });
    expect(bar).toBeDefined();
  });

  it("renders a progressbar without an accessible name when aria-label is omitted", () => {
    render(<Bar value={50} />);
    const bar = screen.getByRole("progressbar");
    expect(bar.getAttribute("aria-label")).toBeNull();
  });
});

describe("Bar marker", () => {
  it("places the marker at the given percentage", () => {
    render(<Bar value={50} marker={60} />);
    expect(screen.getByTestId("bar-marker").style.left).toBe("60%");
  });

  it("edges the marker in the background colour so it shows over the fill", () => {
    render(<Bar value={90} marker={60} />);
    const { classList } = screen.getByTestId("bar-marker");
    expect([
      classList.contains("border-x-2"),
      classList.contains("border-background"),
    ]).toEqual([true, true]);
  });

  it("renders no marker when none is given", () => {
    render(<Bar value={50} />);
    expect(screen.queryByTestId("bar-marker")).toBeNull();
  });
});
