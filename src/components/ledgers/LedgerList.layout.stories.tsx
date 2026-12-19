import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { PageContainer } from "@/components/app-shell/PageContainer";
import { LedgerList } from "@/components/ledgers/LedgerList";
import { WithActivity } from "@/components/ledgers/LedgerList.stories";

/**
 * The desktop Ledgers table at tablet and desktop widths, inside the same
 * container as the Ledgers page (`src/app/(app)/ledgers/page.tsx`).
 */
const meta: Meta<typeof LedgerList> = {
  title: "Ledgers/LedgerList/Layout",
  component: LedgerList,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <PageContainer>
        <Story />
      </PageContainer>
    ),
  ],
  args: {
    ...WithActivity.args,
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onNewLedger: () => {},
    onEditLedger: () => Promise.resolve(),
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onDeleteLedger: () => {},
  },
};

export default meta;
type Story = StoryObj<typeof LedgerList>;

function getTableScroller(canvasElement: HTMLElement) {
  const table = canvasElement.querySelector("table");
  const scroller = table?.parentElement;
  const lastAction = table?.querySelector("tbody tr td:last-child");
  if (!scroller || !lastAction) {
    throw new Error("Expected a ledgers table with an actions column");
  }
  return { scroller, lastAction };
}

/**
 * At 820px the table is wider than its card. It scrolls inside the card, so
 * scrolled to the end, the row actions are inside the card and the page itself
 * doesn't scroll sideways (#739).
 */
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
    const page = canvasElement.ownerDocument.documentElement;
    await expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth);

    const { scroller, lastAction } = getTableScroller(canvasElement);
    // Otherwise there is nothing to scroll, and the rest proves nothing.
    await expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth);
    // A card that hides its overflow can be scrolled from script but not by the user.
    await expect(getComputedStyle(scroller).overflowX).toBe("auto");
    scroller.scrollLeft = scroller.scrollWidth;
    await expect(lastAction.getBoundingClientRect().right).toBeLessThanOrEqual(
      scroller.getBoundingClientRect().right + 1,
    );
  },
};

/** From 1024px the page is wide enough for the whole table (#739). */
export const SmallDesktop: Story = {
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
    const { scroller } = getTableScroller(canvasElement);
    await expect(scroller.scrollWidth).toBeLessThanOrEqual(
      scroller.clientWidth,
    );
  },
};
