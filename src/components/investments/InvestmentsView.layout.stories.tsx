import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";

import { PageContainer } from "@/components/app-shell/PageContainer";
import { LEDGER_INVESTMENT_TABLE_COPY } from "@/components/investments/copy";
import { InvestmentsView } from "@/components/investments/InvestmentsView";
import { CompleteMonth } from "@/components/investments/InvestmentsView.stories";
import { makeLedgerMonthFigures } from "@/lib/reconciliation/fixtures";

/** The Investments page at phone width, inside the page's own container. */
const meta: Meta<typeof InvestmentsView> = {
  title: "Investments/InvestmentsView/Layout",
  component: InvestmentsView,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <PageContainer>
        <Story />
      </PageContainer>
    ),
  ],
  args: {
    ...CompleteMonth.args,
    // Wide enough that the per-ledger table is wider than a phone's card.
    ledgerFigures: [
      makeLedgerMonthFigures({
        cashBalance: 12500,
        investmentBalance: 148250,
        ledgerName: "Long-term Savings",
        monthlyInvestmentTarget: 2400,
      }),
    ],
  },
};

export default meta;
type Story = StoryObj<typeof InvestmentsView>;

/**
 * At 375px the per-ledger table is wider than its card. It scrolls inside the
 * card, so every figure can be reached and the page itself doesn't scroll
 * sideways (#954).
 */
export const Mobile: Story = {
  globals: { viewport: { value: "phone375" } },
  parameters: {
    viewport: {
      options: {
        phone375: {
          name: "Phone (375px)",
          styles: { height: "812px", width: "375px" },
          type: "mobile",
        },
      },
    },
  },
  play: async ({ canvasElement }) => {
    const page = canvasElement.ownerDocument.documentElement;
    await expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth);

    const table = within(canvasElement)
      .getByRole("columnheader", {
        name: LEDGER_INVESTMENT_TABLE_COPY.columnNetBuySell,
      })
      .closest("table");
    const scroller = table?.parentElement;
    const lastFigure = table?.querySelector("tbody tr td:last-child");
    if (!scroller || !lastFigure) throw new Error("Expected a ledger table");
    // Otherwise there is nothing to scroll, and the rest proves nothing.
    await expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth);
    // A card that hides its overflow can be scrolled from script but not by the user.
    await expect(getComputedStyle(scroller).overflowX).toBe("auto");
    scroller.scrollLeft = scroller.scrollWidth;
    await expect(lastFigure.getBoundingClientRect().right).toBeLessThanOrEqual(
      scroller.getBoundingClientRect().right + 1,
    );
    scroller.scrollLeft = 0;
  },
};
