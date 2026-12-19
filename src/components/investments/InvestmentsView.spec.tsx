import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PAGE_BREADCRUMB_COPY } from "@/components/breadcrumb/PageBreadcrumb";
import {
  HOLDING_SPLIT_COPY,
  INVESTMENTS_VIEW_COPY,
  LEDGER_INVESTMENT_TABLE_COPY,
  MISSING_INPUTS_CARD_COPY,
  POSTURE_CARD_COPY,
  RECOMMENDATION_CARD_COPY,
  TARGET_ALLOCATION_COPY,
} from "@/components/investments/copy";
import {
  InvestmentsView,
  type InvestmentsViewProps,
} from "@/components/investments/InvestmentsView";
import { explainTrade } from "@/components/investments/trade-explanation";
import { Posture } from "@/lib/firebase/schema/investments";
import {
  makeInvestmentAccount,
  makeInvestmentsSummary,
  makeLedgerMonthFigures,
  makeRecommendation,
  makeTradeBreakdown,
} from "@/lib/reconciliation/fixtures";

afterEach(cleanup);

function makeProps(
  overrides: Partial<InvestmentsViewProps> = {},
): InvestmentsViewProps {
  return {
    accounts: [makeInvestmentAccount()],
    isLoading: false,
    ledgerFigures: [makeLedgerMonthFigures()],
    onAddHolding: vi.fn(),
    onDeleteHolding: vi.fn(),
    onEditHolding: vi.fn(),
    onPostureChange: vi.fn(),
    posture: Posture.Balanced,
    summary: makeInvestmentsSummary(),
    ...overrides,
  };
}

describe("InvestmentsView — header", () => {
  it("has a breadcrumb back to the dashboard", () => {
    render(<InvestmentsView {...makeProps()} />);
    expect(
      screen.getByRole("navigation", { name: PAGE_BREADCRUMB_COPY.navLabel })
        .textContent,
    ).toBe(
      `${PAGE_BREADCRUMB_COPY.dashboard} / ${INVESTMENTS_VIEW_COPY.title}`,
    );
  });

  it("summarizes the total invested across ledgers", () => {
    render(
      <InvestmentsView
        {...makeProps({
          ledgerFigures: [
            makeLedgerMonthFigures(),
            makeLedgerMonthFigures({ ledgerId: "ledger-2" }),
          ],
          summary: makeInvestmentsSummary({ totalInvested: 7250 }),
        })}
      />,
    );
    expect(
      screen.getByText(INVESTMENTS_VIEW_COPY.titleSummary("$7,250.00", 2)),
    ).toBeDefined();
  });
});

describe("InvestmentsView — with data", () => {
  it("renders the recommendation", () => {
    render(
      <InvestmentsView
        {...makeProps({
          summary: makeInvestmentsSummary({
            recommendation: makeRecommendation({ recommendedAmount: 412 }),
          }),
        })}
      />,
    );
    expect(
      screen.getByText(RECOMMENDATION_CARD_COPY.buy("$412.00")),
    ).toBeDefined();
  });

  it("renders the per-ledger table", () => {
    render(<InvestmentsView {...makeProps()} />);
    expect(screen.getByText(LEDGER_INVESTMENT_TABLE_COPY.title)).toBeDefined();
  });
});

describe("InvestmentsView — recommendation", () => {
  it("explains the recommendation", () => {
    const trade = makeTradeBreakdown({ margin: 215 });
    render(
      <InvestmentsView
        {...makeProps({
          summary: makeInvestmentsSummary({
            recommendation: makeRecommendation({ trade }),
          }),
        })}
      />,
    );
    expect(screen.getByText(explainTrade(trade).join(" "))).toBeDefined();
  });

  it("puts the posture above the recommendation", () => {
    render(
      <InvestmentsView
        {...makeProps({
          summary: makeInvestmentsSummary({
            recommendation: makeRecommendation(),
          }),
        })}
      />,
    );
    const posture = screen.getByText(POSTURE_CARD_COPY.title);
    const recommendation = screen.getByText(RECOMMENDATION_CARD_COPY.title);
    expect(
      posture.compareDocumentPosition(recommendation) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});

describe("InvestmentsView — balances missing", () => {
  const props = makeProps({
    summary: makeInvestmentsSummary({
      recommendation: { missing: "balances" },
    }),
  });

  it("links to Reconcile to enter them", () => {
    render(<InvestmentsView {...props} />);
    const link = screen.getByText(MISSING_INPUTS_CARD_COPY.balances.title);
    expect(link.closest("a")?.getAttribute("href")).toBe("/reconcile");
  });

  it("shows no recommendation", () => {
    render(<InvestmentsView {...props} />);
    expect(screen.queryByText(RECOMMENDATION_CARD_COPY.title)).toBeNull();
  });

  it("hides the holding split", () => {
    render(<InvestmentsView {...props} />);
    expect(screen.queryByText(HOLDING_SPLIT_COPY.title)).toBeNull();
  });

  it("still shows the ledgers' buys and sells", () => {
    render(<InvestmentsView {...props} />);
    expect(
      screen.getByText(
        RECOMMENDATION_CARD_COPY.buysAndSells("$450.00", "$120.00"),
      ),
    ).toBeDefined();
  });

  it("still lets the user choose a posture", () => {
    render(<InvestmentsView {...props} />);
    expect(screen.getByText(POSTURE_CARD_COPY.title)).toBeDefined();
  });
});

describe("InvestmentsView — previewing each posture's trade", () => {
  const tradeByPosture = {
    [Posture.Aggressive]: 640,
    [Posture.Balanced]: 330,
    [Posture.Conservative]: -75,
  };
  const summary = makeInvestmentsSummary({
    recommendation: makeRecommendation({ tradeByPosture }),
  });

  it("shows each posture's trade in the posture picker", () => {
    render(<InvestmentsView {...makeProps({ summary })} />);
    expect(
      screen.getByText(RECOMMENDATION_CARD_COPY.buy("$640.00")),
    ).toBeDefined();
  });

  it("shows no trades while balances are missing", () => {
    render(
      <InvestmentsView
        {...makeProps({
          summary: makeInvestmentsSummary({
            recommendation: { missing: "balances" },
          }),
        })}
      />,
    );
    expect(
      screen.queryByText(RECOMMENDATION_CARD_COPY.buy("$640.00")),
    ).toBeNull();
  });

  it("shows no trades without ledgers", () => {
    render(<InvestmentsView {...makeProps({ ledgerFigures: [], summary })} />);
    expect(
      screen.queryByText(RECOMMENDATION_CARD_COPY.buy("$640.00")),
    ).toBeNull();
  });
});

describe("InvestmentsView — current allocation", () => {
  it("works out current shares from the stored holding balances", () => {
    render(
      <InvestmentsView
        {...makeProps({
          accounts: [makeInvestmentAccount({ id: "a", targetPercent: 60 })],
          holdingSnapshot: { holdingBalances: { a: 500 }, month: "2026-09" },
        })}
      />,
    );
    expect(
      screen.getByText(TARGET_ALLOCATION_COPY.current(100, 40)),
    ).toBeDefined();
  });
});

describe("InvestmentsView — no investment accounts", () => {
  const props = makeProps({
    accounts: [],
    summary: makeInvestmentsSummary({
      recommendation: { missing: "holdings" },
    }),
  });

  it("offers to add the first holding", () => {
    render(<InvestmentsView {...props} />);
    expect(screen.getByText(TARGET_ALLOCATION_COPY.noHoldings)).toBeDefined();
  });

  it("asks for a holding in place of the recommendation", () => {
    render(<InvestmentsView {...props} />);
    expect(
      screen.getByText(MISSING_INPUTS_CARD_COPY.holdings.title),
    ).toBeDefined();
  });

  it("hides the holding split", () => {
    render(<InvestmentsView {...props} />);
    expect(screen.queryByText(HOLDING_SPLIT_COPY.title)).toBeNull();
  });
});

describe("InvestmentsView — buy that can't be split", () => {
  it("asks for holdings' targets", () => {
    const props = makeProps();
    render(
      <InvestmentsView
        {...props}
        summary={{
          ...props.summary,
          recommendation: makeRecommendation({
            holdingSplit: [],
            recommendedAmount: 300,
          }),
        }}
      />,
    );
    expect(screen.getByText(HOLDING_SPLIT_COPY.noTargets)).toBeDefined();
  });
});

describe("InvestmentsView — no ledgers", () => {
  const props = makeProps({ ledgerFigures: [] });

  it("links to ledgers", () => {
    render(<InvestmentsView {...props} />);
    const link = screen.getByText(INVESTMENTS_VIEW_COPY.noLedgers);
    expect(link.closest("a")?.getAttribute("href")).toBe("/ledgers");
  });

  it("hides the recommendation", () => {
    render(<InvestmentsView {...props} />);
    expect(screen.queryByText(RECOMMENDATION_CARD_COPY.title)).toBeNull();
  });

  it("hides the holding split", () => {
    render(<InvestmentsView {...props} />);
    expect(screen.queryByText(HOLDING_SPLIT_COPY.title)).toBeNull();
  });

  it("hides the invested summary", () => {
    render(<InvestmentsView {...props} />);
    expect(
      screen.queryByText(INVESTMENTS_VIEW_COPY.titleSummary("$6,400.00", 0)),
    ).toBeNull();
  });

  it("still lets the user choose a posture", () => {
    render(<InvestmentsView {...props} />);
    expect(screen.getByText(POSTURE_CARD_COPY.title)).toBeDefined();
  });

  it("still lets the user add a holding", () => {
    render(<InvestmentsView {...props} />);
    expect(screen.getByText(TARGET_ALLOCATION_COPY.addButton)).toBeDefined();
  });
});

describe("InvestmentsView — load failure", () => {
  it("shows the load error", () => {
    render(<InvestmentsView {...makeProps({ loadFailed: true })} />);
    expect(screen.getByText(INVESTMENTS_VIEW_COPY.loadFailed)).toBeDefined();
  });

  it("does not show figures that may be wrong", () => {
    render(<InvestmentsView {...makeProps({ loadFailed: true })} />);
    expect(screen.queryByText(RECOMMENDATION_CARD_COPY.title)).toBeNull();
  });
});

describe("InvestmentsView — refresh failure", () => {
  it("says the figures may be out of date", () => {
    render(<InvestmentsView {...makeProps({ refreshFailed: true })} />);
    expect(screen.getByText(INVESTMENTS_VIEW_COPY.refreshFailed)).toBeDefined();
  });

  it("keeps showing the last good figures", () => {
    render(
      <InvestmentsView
        {...makeProps({
          refreshFailed: true,
          summary: makeInvestmentsSummary({
            recommendation: makeRecommendation(),
          }),
        })}
      />,
    );
    expect(screen.getByText(RECOMMENDATION_CARD_COPY.title)).toBeDefined();
  });
});

describe("InvestmentsView — loading state", () => {
  it("does not render the title when isLoading is true", () => {
    render(<InvestmentsView {...makeProps({ isLoading: true })} />);
    expect(
      screen.queryByRole("heading", { name: INVESTMENTS_VIEW_COPY.title }),
    ).toBeNull();
  });

  it("keeps the way back to the dashboard while loading", () => {
    render(<InvestmentsView {...makeProps({ isLoading: true })} />);
    expect(
      screen.getByRole("navigation", { name: PAGE_BREADCRUMB_COPY.navLabel }),
    ).toBeDefined();
  });

  it("renders skeleton placeholders when isLoading is true", () => {
    const { container } = render(
      <InvestmentsView {...makeProps({ isLoading: true })} />,
    );
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(
      0,
    );
  });
});
