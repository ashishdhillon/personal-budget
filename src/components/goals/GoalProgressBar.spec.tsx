import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { GOAL_CARD_COPY } from "@/components/goals/copy";
import { GoalProgressBar } from "@/components/goals/GoalProgressBar";

afterEach(cleanup);

describe("GoalProgressBar — funded amount", () => {
  it("shows the funded amount formatted as currency", () => {
    render(
      <GoalProgressBar
        fundedAmount={2500}
        spentAmount={0}
        targetAmount={10000}
      />,
    );
    expect(screen.getByText("$2,500.00")).toBeDefined();
  });

  it("shows the target amount via the ofTarget copy", () => {
    render(
      <GoalProgressBar
        fundedAmount={1000}
        spentAmount={0}
        targetAmount={8000}
      />,
    );
    expect(
      screen.getByText(GOAL_CARD_COPY.ofTarget("$8,000.00")),
    ).toBeDefined();
  });
});

describe("GoalProgressBar — percent funded", () => {
  it("shows the funded percentage via the fundedLabel copy", () => {
    render(
      <GoalProgressBar
        fundedAmount={1000}
        spentAmount={0}
        targetAmount={4000}
      />,
    );
    expect(screen.getByText(GOAL_CARD_COPY.fundedLabel(25))).toBeDefined();
  });

  it("shows 0% funded when targetAmount is 0", () => {
    render(
      <GoalProgressBar fundedAmount={0} spentAmount={0} targetAmount={0} />,
    );
    expect(screen.getByText(GOAL_CARD_COPY.fundedLabel(0))).toBeDefined();
  });

  it("caps at 99% when not yet fully funded", () => {
    render(
      <GoalProgressBar
        fundedAmount={9999}
        spentAmount={0}
        targetAmount={10000}
      />,
    );
    expect(screen.getByText(GOAL_CARD_COPY.fundedLabel(99))).toBeDefined();
  });

  it("shows 100% when fully funded", () => {
    render(
      <GoalProgressBar
        fundedAmount={5000}
        spentAmount={0}
        targetAmount={5000}
      />,
    );
    expect(screen.getByText(GOAL_CARD_COPY.fundedLabel(100))).toBeDefined();
  });
});

describe("GoalProgressBar — amount remaining", () => {
  it("shows amount to go when not fully funded", () => {
    render(
      <GoalProgressBar
        fundedAmount={1000}
        spentAmount={0}
        targetAmount={5000}
      />,
    );
    expect(
      screen.getByText(GOAL_CARD_COPY.toGoLabel("$4,000.00")),
    ).toBeDefined();
  });

  it("does not show the to-go label when fully funded", () => {
    render(
      <GoalProgressBar
        fundedAmount={5000}
        spentAmount={0}
        targetAmount={5000}
      />,
    );
    expect(screen.queryByText(/to go/)).toBeNull();
  });
});

describe("GoalProgressBar — fully funded indicator", () => {
  it("shows the fully funded label when fundedAmount equals targetAmount", () => {
    render(
      <GoalProgressBar
        fundedAmount={3000}
        spentAmount={0}
        targetAmount={3000}
      />,
    );
    expect(screen.getByText(GOAL_CARD_COPY.fullyFunded)).toBeDefined();
  });

  it("shows the fully funded label when fundedAmount exceeds targetAmount", () => {
    render(
      <GoalProgressBar
        fundedAmount={4000}
        spentAmount={0}
        targetAmount={3000}
      />,
    );
    expect(screen.getByText(GOAL_CARD_COPY.fullyFunded)).toBeDefined();
  });

  it("does not show fully funded label when not fully funded", () => {
    render(
      <GoalProgressBar
        fundedAmount={2999}
        spentAmount={0}
        targetAmount={3000}
      />,
    );
    expect(screen.queryByText(GOAL_CARD_COPY.fullyFunded)).toBeNull();
  });

  it("shows what has been spent and what is still funded", () => {
    render(
      <GoalProgressBar
        fundedAmount={1200}
        spentAmount={725.5}
        targetAmount={3000}
      />,
    );
    expect(
      screen.getByText(GOAL_CARD_COPY.spentLabel("$725.50", "$474.50")),
    ).toBeDefined();
  });

  it("leaves out the spent line when nothing has been spent", () => {
    render(
      <GoalProgressBar
        fundedAmount={1200}
        spentAmount={0}
        targetAmount={3000}
      />,
    );
    expect(
      screen.queryByText(GOAL_CARD_COPY.spentLabel("$0.00", "$1,200.00")),
    ).toBeNull();
  });

  it("says a fully spent goal is ready to close", () => {
    render(
      <GoalProgressBar
        fundedAmount={3000}
        spentAmount={3000}
        targetAmount={3000}
      />,
    );
    expect(screen.getByText(GOAL_CARD_COPY.fullySpent)).toBeDefined();
  });
});

describe("GoalProgressBar — cash cap warning", () => {
  it("warns when the target is above the ledger's cash cap", () => {
    render(
      <GoalProgressBar
        cashCap={500}
        fundedAmount={0}
        spentAmount={0}
        targetAmount={1200}
      />,
    );
    expect(screen.queryByRole("button")).not.toBeNull();
  });

  it("does not warn when the target is within the cash cap", () => {
    render(
      <GoalProgressBar
        cashCap={5000}
        fundedAmount={0}
        spentAmount={0}
        targetAmount={1200}
      />,
    );
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("does not warn when the ledger has no cash cap", () => {
    render(
      <GoalProgressBar fundedAmount={0} spentAmount={0} targetAmount={1200} />,
    );
    expect(screen.queryByRole("button")).toBeNull();
  });
});
