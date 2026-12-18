import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  POSTURE_CARD_COPY,
  RECOMMENDATION_CARD_COPY,
} from "@/components/investments/copy";
import { PostureCard } from "@/components/investments/PostureCard";
import { Posture } from "@/lib/firebase/schema/investments";

afterEach(cleanup);

const option = (label: string) => screen.getByRole("button", { name: label });

describe("PostureCard — collapsed", () => {
  it.each([
    [Posture.Aggressive, POSTURE_CARD_COPY.postureAggressiveSummary],
    [Posture.Balanced, POSTURE_CARD_COPY.postureBalancedSummary],
    [Posture.Conservative, POSTURE_CARD_COPY.postureConservativeSummary],
  ])("summarizes %s in one line", (posture, summary) => {
    render(<PostureCard onPostureChange={vi.fn()} posture={posture} />);
    expect(screen.getByText(summary)).toBeDefined();
  });

  it("names the current posture", () => {
    render(
      <PostureCard onPostureChange={vi.fn()} posture={Posture.Conservative} />,
    );
    expect(
      screen.getByText(POSTURE_CARD_COPY.postureConservative, {
        selector: "p",
      }),
    ).toBeDefined();
  });

  it("hides the options", () => {
    render(
      <PostureCard onPostureChange={vi.fn()} posture={Posture.Balanced} />,
    );
    expect(
      screen.queryByRole("button", {
        name: POSTURE_CARD_COPY.postureAggressive,
      }),
    ).toBeNull();
  });

  it("offers to change the posture", () => {
    render(
      <PostureCard onPostureChange={vi.fn()} posture={Posture.Balanced} />,
    );
    expect(option(POSTURE_CARD_COPY.change).getAttribute("aria-expanded")).toBe(
      "false",
    );
  });

  it("still shows why a choice couldn't be saved", () => {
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

describe("PostureCard — expanding", () => {
  it("shows every option once expanded", () => {
    render(
      <PostureCard onPostureChange={vi.fn()} posture={Posture.Balanced} />,
    );
    fireEvent.click(option(POSTURE_CARD_COPY.change));
    expect(
      screen
        .getAllByRole("button")
        .filter((button) => button.hasAttribute("aria-pressed"))
        .map((button) => button.textContent),
    ).toEqual([
      POSTURE_CARD_COPY.postureConservative,
      POSTURE_CARD_COPY.postureBalanced,
      POSTURE_CARD_COPY.postureAggressive,
    ]);
  });

  it("collapses again when done", () => {
    render(
      <PostureCard
        defaultExpanded
        onPostureChange={vi.fn()}
        posture={Posture.Balanced}
      />,
    );
    fireEvent.click(option(POSTURE_CARD_COPY.done));
    expect(
      screen.queryByRole("button", {
        name: POSTURE_CARD_COPY.postureAggressive,
      }),
    ).toBeNull();
  });

  it("explains each option", () => {
    render(
      <PostureCard
        defaultExpanded
        onPostureChange={vi.fn()}
        posture={Posture.Balanced}
      />,
    );
    expect(
      option(POSTURE_CARD_COPY.postureAggressive).getAttribute(
        "aria-describedby",
      ),
    ).toBe(screen.getByText(POSTURE_CARD_COPY.postureAggressiveDescription).id);
  });
});

describe("PostureCard — choosing a posture", () => {
  it("marks the current posture as pressed", () => {
    render(
      <PostureCard
        defaultExpanded
        onPostureChange={vi.fn()}
        posture={Posture.Aggressive}
      />,
    );
    expect(
      option(POSTURE_CARD_COPY.postureAggressive).getAttribute("aria-pressed"),
    ).toBe("true");
  });

  it("marks the other postures as not pressed", () => {
    render(
      <PostureCard
        defaultExpanded
        onPostureChange={vi.fn()}
        posture={Posture.Aggressive}
      />,
    );
    expect(
      option(POSTURE_CARD_COPY.postureConservative).getAttribute(
        "aria-pressed",
      ),
    ).toBe("false");
  });

  it("reports the chosen posture", () => {
    const onPostureChange = vi.fn();
    render(
      <PostureCard
        defaultExpanded
        onPostureChange={onPostureChange}
        posture={Posture.Balanced}
      />,
    );
    fireEvent.click(option(POSTURE_CARD_COPY.postureConservative));
    expect(onPostureChange).toHaveBeenCalledWith(Posture.Conservative);
  });

  it("saves the posture shown, which may stand in for an unreadable one", () => {
    const onPostureChange = vi.fn();
    render(
      <PostureCard
        defaultExpanded
        onPostureChange={onPostureChange}
        posture={Posture.Balanced}
      />,
    );
    fireEvent.click(option(POSTURE_CARD_COPY.postureBalanced));
    expect(onPostureChange).toHaveBeenCalledWith(Posture.Balanced);
  });

  it("ignores clicks while saving", () => {
    const onPostureChange = vi.fn();
    render(
      <PostureCard
        defaultExpanded
        isSaving
        onPostureChange={onPostureChange}
        posture={Posture.Balanced}
      />,
    );
    fireEvent.click(option(POSTURE_CARD_COPY.postureAggressive));
    expect(onPostureChange).not.toHaveBeenCalled();
  });

  it("keeps keyboard focus on the chosen option while saving", () => {
    const props = {
      defaultExpanded: true,
      onPostureChange: vi.fn(),
      posture: Posture.Balanced,
    };
    const { rerender } = render(<PostureCard {...props} />);
    const aggressive = option(POSTURE_CARD_COPY.postureAggressive);
    aggressive.focus();
    rerender(<PostureCard {...props} isSaving />);
    // happy-dom keeps focus on natively disabled buttons; browsers drop it.
    expect(aggressive.hasAttribute("disabled")).toBe(false);
    expect(document.activeElement).toBe(aggressive);
  });
});

describe("PostureCard — previewing each posture's trade", () => {
  const tradeByPosture = {
    [Posture.Aggressive]: 500,
    [Posture.Balanced]: 0,
    [Posture.Conservative]: -200,
  };

  it.each([
    [
      POSTURE_CARD_COPY.postureAggressive,
      RECOMMENDATION_CARD_COPY.buy("$500.00"),
    ],
    [POSTURE_CARD_COPY.postureBalanced, RECOMMENDATION_CARD_COPY.hold],
    [
      POSTURE_CARD_COPY.postureConservative,
      RECOMMENDATION_CARD_COPY.sell("$200.00"),
    ],
  ])("shows the trade %s would recommend", (label, trade) => {
    render(
      <PostureCard
        defaultExpanded
        onPostureChange={vi.fn()}
        posture={Posture.Balanced}
        tradeByPosture={tradeByPosture}
      />,
    );
    const [tradeId] = (
      option(label).getAttribute("aria-describedby") ?? ""
    ).split(" ");
    expect(document.getElementById(tradeId ?? "")?.textContent).toBe(trade);
  });

  it("shows no trades without a recommendation", () => {
    render(
      <PostureCard
        defaultExpanded
        onPostureChange={vi.fn()}
        posture={Posture.Balanced}
      />,
    );
    expect(screen.queryByText(RECOMMENDATION_CARD_COPY.hold)).toBeNull();
  });
});
