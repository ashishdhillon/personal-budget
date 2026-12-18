import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";

import { LEDGER_GOALS_SUMMARY_COPY } from "@/components/ledger-detail/copy";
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

function getGoalsScroller(canvasElement: HTMLElement) {
  const scroller = canvasElement.querySelector<HTMLElement>(
    "[data-goals-scroller]",
  );
  if (!scroller) throw new Error("Expected a goals table");
  return scroller;
}

/** The goals table's # column, shown only when the goals card is wide (#826). */
function getGoalPriorityDisplay(canvasElement: HTMLElement) {
  const header = getGoalsScroller(canvasElement).querySelector("th");
  if (!header) throw new Error("Expected a goals table header");
  return getComputedStyle(header).display;
}

/** The goals come before the transactions at every width (#869). */
async function expectGoalsAboveTransactions(canvasElement: HTMLElement) {
  const goalsHeading = within(canvasElement).getByRole("heading", {
    name: LEDGER_GOALS_SUMMARY_COPY.title,
  });
  const transactionTable = [...canvasElement.querySelectorAll("table")].find(
    (table) => table.closest("[data-goals-scroller]") === null,
  );
  await expect(goalsHeading.getBoundingClientRect().bottom).toBeLessThan(
    transactionTable?.getBoundingClientRect().top ?? -Infinity,
  );
}

/**
 * Every goal's controls show without scrolling the goals table: they are
 * pinned to the card's right edge when the table scrolls (#826).
 */
async function expectGoalActionsVisible(canvasElement: HTMLElement) {
  const scroller = getGoalsScroller(canvasElement);
  const actions = scroller.querySelectorAll("tbody td:last-child button");
  if (actions.length === 0) throw new Error("Expected goal action buttons");
  const card = scroller.getBoundingClientRect();
  for (const action of actions) {
    const { left, right } = action.getBoundingClientRect();
    await expect(left).toBeGreaterThanOrEqual(card.left - 1);
    await expect(right).toBeLessThanOrEqual(card.right + 1);
  }
}

/** A full-width goals card fits its whole table and keeps the # column. */
async function expectGoalsTableFits(canvasElement: HTMLElement) {
  const scroller = getGoalsScroller(canvasElement);
  await expect(scroller.scrollWidth).toBeLessThanOrEqual(scroller.clientWidth);
  await expect(getGoalPriorityDisplay(canvasElement)).toBe("table-cell");
}

/**
 * At phone width both tables scroll inside their cards (#798). The goals card
 * is narrow, so it drops the # column and keeps its actions pinned (#826).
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
    await expectPageWithinViewport(canvasElement);
    await expectGoalsAboveTransactions(canvasElement);
    const scroller = getGoalsScroller(canvasElement);
    // Otherwise nothing would be hidden, and the pin proves nothing.
    await expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth);
    // A card that hides its overflow can be scrolled from script but not by the user.
    await expect(getComputedStyle(scroller).overflowX).toBe("auto");
    await expect(getGoalPriorityDisplay(canvasElement)).toBe("none");
    await expectGoalActionsVisible(canvasElement);
  },
};

/** At tablet width the goals card is full width, so its table fits. */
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
    await expectGoalsAboveTransactions(canvasElement);
    await expectGoalsTableFits(canvasElement);
    await expectGoalActionsVisible(canvasElement);
  },
};

/**
 * Large amounts make the transaction table wider, and it scrolls inside its
 * card instead of widening the page.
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
    await expectGoalsAboveTransactions(canvasElement);
    await expectGoalsTableFits(canvasElement);
    await expectGoalActionsVisible(canvasElement);
  },
};

/** At 1280px both cards are full width. */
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
    await expectGoalsAboveTransactions(canvasElement);
    await expectGoalsTableFits(canvasElement);
    await expectGoalActionsVisible(canvasElement);
  },
};
