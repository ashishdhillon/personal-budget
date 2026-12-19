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

describe("Bar overspent segment", () => {
  it("draws the overspent segment right after the value", () => {
    render(<Bar value={40} overspent={60} />);
    expect(screen.getByTestId("bar-overspent").style.width).toBe("60%");
  });

  it("fills the overspent segment in the destructive colour", () => {
    render(<Bar value={40} overspent={60} />);
    expect(
      screen.getByTestId("bar-overspent").classList.contains("bg-destructive"),
    ).toBe(true);
  });

  it("trims the overspent segment to the room left after the value", () => {
    render(<Bar value={70} overspent={60} />);
    expect(screen.getByTestId("bar-overspent").style.width).toBe("30%");
  });

  it("draws no overspent segment by default", () => {
    render(<Bar value={100} />);
    expect(screen.queryByTestId("bar-overspent")).toBeNull();
  });

  it("forwards aria-valuetext to the progressbar", () => {
    render(<Bar value={40} overspent={60} aria-valuetext="Over by $5" />);
    expect(
      screen.getByRole("progressbar").getAttribute("aria-valuetext"),
    ).toBe("Over by $5");
  });
});

describe("Bar owed segment", () => {
  it("draws the owed segment right after the value", () => {
    render(<Bar value={40} owed={30} overspent={30} />);
    expect(screen.getByTestId("bar-owed").style.width).toBe("30%");
  });

  it("fills the owed segment in a grey darker than the track", () => {
    render(<Bar value={40} owed={30} />);
    expect(
      screen
        .getByTestId("bar-owed")
        .classList.contains("bg-muted-foreground/60"),
    ).toBe(true);
  });

  it("leaves the overspent segment only the room after both", () => {
    render(<Bar value={40} owed={40} overspent={60} />);
    expect(screen.getByTestId("bar-overspent").style.width).toBe("20%");
  });

  it("keeps a thin owed segment wide enough to show past its divider", () => {
    render(<Bar value={40} owed={0.5} />);
    expect(screen.getByTestId("bar-owed").classList.contains("min-w-1")).toBe(
      true,
    );
  });

  it("draws no owed segment by default", () => {
    render(<Bar value={40} overspent={60} />);
    expect(screen.queryByTestId("bar-owed")).toBeNull();
  });
});
