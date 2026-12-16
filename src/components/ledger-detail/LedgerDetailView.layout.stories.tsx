import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";

import { LEDGER_DETAIL_COPY } from "@/components/ledger-detail/copy";
import { LedgerDetailView } from "@/components/ledger-detail/LedgerDetailView";
import {
  ledgerDetailStoryArgs,
  mockTransactions,
} from "@/components/ledger-detail/LedgerDetailView-stories/fixtures";

/** The ledger page at phone, tablet and desktop widths. */
const meta: Meta<typeof LedgerDetailView> = {
  title: "Ledgers/LedgerDetailView/Layout",
  component: LedgerDetailView,
  parameters: { layout: "fullscreen" },
  args: ledgerDetailStoryArgs,
};

export default meta;
type Story = StoryObj<typeof LedgerDetailView>;

/** On main the two columns widened the page at tablet widths (#802). */
async function expectPageWithinViewport(canvasElement: HTMLElement) {
  const page = canvasElement.ownerDocument.documentElement;
  await expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth);
}

/**
 * The goals table is wider than its 360px column. It scrolls inside its card,
 * so scrolled to the end, the last goal action is inside the card (#798).
 */
async function expectGoalActionsReachable(canvasElement: HTMLElement) {
  // The transaction table comes first, then the goals table.
  const goalsTable = canvasElement.querySelectorAll("table")[1];
  const scroller = goalsTable?.parentElement;
  const lastAction = goalsTable?.querySelector("tbody tr td:last-child");
  if (!scroller || !lastAction) {
    throw new Error("Expected a goals table with an actions column");
  }
  // A card that hides its overflow can be scrolled from script but not by the user.
  await expect(getComputedStyle(scroller).overflowX).toBe("auto");
  scroller.scrollLeft = scroller.scrollWidth;
  await expect(lastAction.getBoundingClientRect().right).toBeLessThanOrEqual(
    scroller.getBoundingClientRect().right + 1,
  );
}

/** At phone width both tables scroll inside their cards (#798). */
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
    await expectPageWithinViewport(canvasElement);
    await expectGoalActionsReachable(canvasElement);
  },
};

/** Below 1024px the goals stack under the transactions, so both tables get the full width. */
export const Tablet: Story = {
  globals: { viewport: { value: "tablet820" } },
  parameters: {
    viewport: {
      options: {
        tablet820: {
          name: "Tablet (820px)",
          styles: { height: "1180px", width: "820px" },
          type: "tablet",
        },
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expectPageWithinViewport(canvasElement);
    const transactionTable = canvasElement.querySelector("table");
    const goalsHeading = within(canvasElement).getByRole("heading", {
      name: LEDGER_DETAIL_COPY.goalsSectionTitle,
    });
    await expect(goalsHeading.getBoundingClientRect().top).toBeGreaterThan(
      transactionTable?.getBoundingClientRect().bottom ?? Infinity,
    );
  },
};

/**
 * From 1024px the transaction column is about 600px wide. Large amounts make
 * the table wider than that, and it scrolls inside its card instead of
 * widening the page.
 */
export const SmallDesktop: Story = {
  args: {
    transactions: mockTransactions.map((tx) => ({
      ...tx,
      amount: tx.amount * 1000,
    })),
  },
  globals: { viewport: { value: "desktop1024" } },
  parameters: {
    viewport: {
      options: {
        desktop1024: {
          name: "Small desktop (1024px)",
          styles: { height: "768px", width: "1024px" },
          type: "desktop",
        },
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expectPageWithinViewport(canvasElement);
    await expectGoalActionsReachable(canvasElement);
  },
};

/** At 1280px the goals column is still 360px, narrower than its table. */
export const Desktop: Story = {
  globals: { viewport: { value: "desktop1280" } },
  parameters: {
    viewport: {
      options: {
        desktop1280: {
          name: "Desktop (1280px)",
          styles: { height: "800px", width: "1280px" },
          type: "desktop",
        },
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expectPageWithinViewport(canvasElement);
    await expectGoalActionsReachable(canvasElement);
  },
};
