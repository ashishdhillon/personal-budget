import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { SaveDotRing } from "@/components/reconcile/SaveDotRing";

afterEach(cleanup);

const LABEL = "Waiting";

function dots(): SVGCircleElement[] {
  return Array.from(
    screen.getByRole("img", { name: LABEL }).querySelectorAll("circle"),
  );
}

describe("SaveDotRing", () => {
  it("draws eight dots", () => {
    render(<SaveDotRing label={LABEL} motion="pulse" />);
    expect(dots()).toHaveLength(8);
  });

  it("pulses every dot together while waiting", () => {
    render(<SaveDotRing label={LABEL} motion="pulse" />);
    expect(dots().map((dot) => dot.style.animationDelay)).toEqual(
      Array.from({ length: 8 }, () => ""),
    );
  });

  it("staggers the dots a tenth of a second apart while saving", () => {
    render(<SaveDotRing label={LABEL} motion="chase" />);
    expect(dots().map((dot) => dot.style.animationDelay)).toEqual([
      "-800ms",
      "-700ms",
      "-600ms",
      "-500ms",
      "-400ms",
      "-300ms",
      "-200ms",
      "-100ms",
    ]);
  });

  it("holds the dots dim and still with reduced motion while waiting", () => {
    render(<SaveDotRing label={LABEL} motion="pulse" />);
    expect(dots()[0]?.getAttribute("class")).toContain(
      "motion-reduce:opacity-40",
    );
  });
});
