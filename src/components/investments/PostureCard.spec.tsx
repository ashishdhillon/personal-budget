import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Posture } from "@/lib/firebase/schema/investments";

import { POSTURE_CARD_COPY } from "./copy";
import { PostureCard } from "./PostureCard";

afterEach(cleanup);

describe("PostureCard — renders all posture options", () => {
  it("shows Conservative option", () => {
    render(
      <PostureCard onPostureChange={vi.fn()} posture={Posture.Balanced} />,
    );
    expect(
      screen.getByText(POSTURE_CARD_COPY.postureConservative),
    ).toBeDefined();
  });

  it("shows Balanced option", () => {
    render(
      <PostureCard onPostureChange={vi.fn()} posture={Posture.Conservative} />,
    );
    expect(screen.getByText(POSTURE_CARD_COPY.postureBalanced)).toBeDefined();
  });

  it("shows Aggressive option", () => {
    render(
      <PostureCard onPostureChange={vi.fn()} posture={Posture.Conservative} />,
    );
    expect(screen.getByText(POSTURE_CARD_COPY.postureAggressive)).toBeDefined();
  });
});

describe("PostureCard — active posture is highlighted", () => {
  it("marks the active posture option with aria-pressed", () => {
    render(
      <PostureCard onPostureChange={vi.fn()} posture={Posture.Aggressive} />,
    );
    const option = screen.getByText(POSTURE_CARD_COPY.postureAggressive);
    expect(option.getAttribute("aria-pressed")).toBe("true");
  });

  it("marks inactive posture options as not pressed", () => {
    render(
      <PostureCard onPostureChange={vi.fn()} posture={Posture.Aggressive} />,
    );
    const conservativeOption = screen.getByText(
      POSTURE_CARD_COPY.postureConservative,
    );
    expect(conservativeOption.getAttribute("aria-pressed")).toBe("false");
  });

  it("highlights Balanced when posture is Balanced", () => {
    render(
      <PostureCard onPostureChange={vi.fn()} posture={Posture.Balanced} />,
    );
    const option = screen.getByText(POSTURE_CARD_COPY.postureBalanced);
    expect(option.getAttribute("aria-pressed")).toBe("true");
  });
});

describe("PostureCard — margin", () => {
  it("shows the margin when known", () => {
    render(
      <PostureCard
        onPostureChange={vi.fn()}
        posture={Posture.Balanced}
        margin={-125}
      />,
    );
    expect(screen.getByText("-$125.00")).toBeDefined();
  });

  it("omits the margin row when unknown", () => {
    render(
      <PostureCard onPostureChange={vi.fn()} posture={Posture.Balanced} />,
    );
    expect(screen.queryByText(POSTURE_CARD_COPY.margin)).toBeNull();
  });
});

describe("PostureCard — choosing a posture", () => {
  it("explains each option", () => {
    render(
      <PostureCard onPostureChange={vi.fn()} posture={Posture.Balanced} />,
    );
    expect(
      screen.getByText(POSTURE_CARD_COPY.postureAggressiveDescription),
    ).toBeDefined();
  });

  it("reports the chosen posture", () => {
    const onPostureChange = vi.fn();
    render(
      <PostureCard
        onPostureChange={onPostureChange}
        posture={Posture.Balanced}
      />,
    );
    fireEvent.click(screen.getByText(POSTURE_CARD_COPY.postureConservative));
    expect(onPostureChange).toHaveBeenCalledWith(Posture.Conservative);
  });

  it("ignores a click on the current posture", () => {
    const onPostureChange = vi.fn();
    render(
      <PostureCard
        onPostureChange={onPostureChange}
        posture={Posture.Balanced}
      />,
    );
    fireEvent.click(screen.getByText(POSTURE_CARD_COPY.postureBalanced));
    expect(onPostureChange).not.toHaveBeenCalled();
  });

  it("ignores clicks while saving", () => {
    const onPostureChange = vi.fn();
    render(
      <PostureCard
        isSaving
        onPostureChange={onPostureChange}
        posture={Posture.Balanced}
      />,
    );
    fireEvent.click(screen.getByText(POSTURE_CARD_COPY.postureAggressive));
    expect(onPostureChange).not.toHaveBeenCalled();
  });

  it("keeps keyboard focus on the chosen option while saving", () => {
    const props = { onPostureChange: vi.fn(), posture: Posture.Balanced };
    const { rerender } = render(<PostureCard {...props} />);
    const option = screen.getByText(POSTURE_CARD_COPY.postureAggressive);
    option.focus();
    rerender(<PostureCard {...props} isSaving />);
    // happy-dom keeps focus on natively disabled buttons; browsers drop it.
    expect(option.hasAttribute("disabled")).toBe(false);
    expect(document.activeElement).toBe(option);
  });

  it("shows why a choice couldn't be saved", () => {
    render(
      <PostureCard
        error={POSTURE_CARD_COPY.saveError}
        onPostureChange={vi.fn()}
        posture={Posture.Balanced}
      />,
    );
    expect(screen.getByRole("alert").textContent).toBe(
      POSTURE_CARD_COPY.saveError,
    );
  });
});
