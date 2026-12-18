import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  GOAL_PURCHASE_ROW_COPY,
  GOAL_PURCHASE_SUMMARY_COPY as COPY,
} from "@/components/goal-purchase/copy";
import type { PurchaseEntry } from "@/components/goal-purchase/GoalPurchaseRow";
import { GoalPurchaseSummary } from "@/components/goal-purchase/GoalPurchaseSummary";
import type { GoalProgress } from "@/lib/goal-progress";

afterEach(cleanup);

function makeProgress(overrides: Partial<GoalProgress> = {}): GoalProgress {
  return {
    coveredAmount: 1200,
    fundedAvailable: 474.5,
    fundedPercent: 40,
    isFullySpent: false,
    leftToFund: 1800,
    leftToSpend: 2274.5,
    owedAmount: 0,
    overTargetAmount: 0,
    remainingTarget: 2274.5,
    spentAmount: 725.5,
    standing: "funding",
    ...overrides,
  };
}

function figure(label: string): string | undefined {
  return screen.getByText(label).nextElementSibling?.textContent ?? undefined;
}

describe("GoalPurchaseSummary", () => {
  it("shows what has been spent", () => {
    render(
      <GoalPurchaseSummary
        ledgerCashBalance={10000}
        purchaseEntries={{}}
        progress={makeProgress()}
        purchases={[]}
      />,
    );
    expect(figure(COPY.spentLabel)).toBe("$725.50");
  });

  it("shows what is currently funded", () => {
    render(
      <GoalPurchaseSummary
        ledgerCashBalance={10000}
        purchaseEntries={{}}
        progress={makeProgress()}
        purchases={[]}
      />,
    );
    expect(figure(COPY.fundedLabel)).toBe("$474.50");
  });

  it("shows what is left of the target after spending", () => {
    render(
      <GoalPurchaseSummary
        ledgerCashBalance={10000}
        purchaseEntries={{}}
        progress={makeProgress()}
        purchases={[]}
      />,
    );
    expect(figure(COPY.remainingTargetLabel)).toBe("$2,274.50");
  });

  it("shows how far spending is over the target once it passes it", () => {
    render(
      <GoalPurchaseSummary
        ledgerCashBalance={10000}
        purchaseEntries={{}}
        progress={makeProgress({
          overTargetAmount: 4228.96,
          remainingTarget: -4228.96,
          standing: "overspent",
        })}
        purchases={[]}
      />,
    );
    expect(figure(COPY.overTargetLabel)).toBe("$4,228.96");
  });

  it("drops the remaining target once spending passes it", () => {
    render(
      <GoalPurchaseSummary
        ledgerCashBalance={10000}
        purchaseEntries={{}}
        progress={makeProgress({
          overTargetAmount: 150,
          remainingTarget: -150,
          standing: "overspent",
        })}
        purchases={[]}
      />,
    );
    expect(screen.queryByText(COPY.remainingTargetLabel)).toBeNull();
  });

  it("marks the over-target amount in the warning colour", () => {
    render(
      <GoalPurchaseSummary
        ledgerCashBalance={10000}
        purchaseEntries={{}}
        progress={makeProgress({
          overTargetAmount: 150,
          remainingTarget: -150,
          standing: "overspent",
        })}
        purchases={[]}
      />,
    );
    expect(
      screen.getByText(COPY.overTargetLabel).nextElementSibling?.className,
    ).toContain("text-amber-700");
  });

  it("says when nothing has been spent", () => {
    render(
      <GoalPurchaseSummary
        ledgerCashBalance={10000}
        purchaseEntries={{}}
        progress={makeProgress()}
        purchases={[]}
      />,
    );
    expect(screen.getByText(COPY.emptyPurchases)).toBeDefined();
  });

  it("lists each purchase with its day and amount", () => {
    render(
      <GoalPurchaseSummary
        ledgerCashBalance={10000}
        purchaseEntries={{}}
        progress={makeProgress()}
        purchases={[
          { id: "p1", amount: 640, date: "2026-03-09", transactionId: "t1" },
        ]}
      />,
    );
    expect(screen.getByRole("listitem").textContent).toBe("Mar 9, 2026$640.00");
  });

  it("marks a purchase with no ledger expense", () => {
    render(
      <GoalPurchaseSummary
        ledgerCashBalance={10000}
        purchaseEntries={{}}
        progress={makeProgress()}
        purchases={[{ id: "p1", amount: 640, date: "2026-03-09" }]}
      />,
    );
    expect(screen.getByRole("listitem").textContent).toBe(
      `${GOAL_PURCHASE_ROW_COPY.unlinkedPurchase("Mar 9, 2026")}$640.00`,
    );
  });
});

describe("GoalPurchaseSummary — purchase summaries and notes", () => {
  function renderWithEntry(entry: PurchaseEntry) {
    render(
      <GoalPurchaseSummary
        ledgerCashBalance={10000}
        purchaseEntries={{ t1: entry }}
        progress={makeProgress()}
        purchases={[
          { id: "p1", amount: 640, date: "2026-03-09", transactionId: "t1" },
        ]}
      />,
    );
  }

  it("titles each purchase with its ledger expense's summary", () => {
    renderWithEntry({ description: "Airfare" });
    expect(screen.getByText("Airfare")).toBeDefined();
  });

  it("shows the expense's notes under the title", () => {
    renderWithEntry({ description: "Airfare", notes: "Booking ref QX4T7B" });
    expect(screen.getByText("Booking ref QX4T7B")).toBeDefined();
  });
});

describe("GoalPurchaseSummary — still funded beyond the ledger's cash", () => {
  function renderWithCash(ledgerCashBalance: number) {
    render(
      <GoalPurchaseSummary
        ledgerCashBalance={ledgerCashBalance}
        purchaseEntries={{}}
        progress={makeProgress({ fundedAvailable: 474.5 })}
        purchases={[]}
      />,
    );
  }

  it("explains a still-funded amount larger than the cash", () => {
    renderWithCash(100);
    expect(screen.getByText(COPY.fundedBeyondCash("$100.00"))).toBeDefined();
  });

  it("adds nothing when the cash covers what is still funded", () => {
    renderWithCash(474.5);
    expect(screen.queryByText(COPY.fundedBeyondCash("$474.50"))).toBeNull();
  });

  it("counts an overspent ledger as having no cash", () => {
    renderWithCash(-50);
    expect(screen.getByText(COPY.fundedBeyondCash("$0.00"))).toBeDefined();
  });
});

describe("GoalPurchaseSummary — owed", () => {
  const owed = makeProgress({
    fundedAvailable: 0,
    owedAmount: 325.5,
    standing: "owed",
  });

  it("shows what the goal still owes", () => {
    render(
      <GoalPurchaseSummary
        ledgerCashBalance={10000}
        purchaseEntries={{}}
        progress={owed}
        purchases={[]}
      />,
    );
    expect(figure(COPY.owedLabel)).toBe("$325.50");
  });

  it("leaves out what is currently funded", () => {
    render(
      <GoalPurchaseSummary
        ledgerCashBalance={10000}
        purchaseEntries={{}}
        progress={owed}
        purchases={[]}
      />,
    );
    expect(screen.queryByText(COPY.fundedLabel)).toBeNull();
  });
});
