import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";

import { InfoTooltip } from "@/components/info-tooltip/InfoTooltip";

const LABEL = "Change this month";

// The popup is portaled to the end of the body, outside the story's canvas.
const popupText = () =>
  document.querySelector('[data-slot="tooltip-content"]')?.textContent;

const meta: Meta<typeof InfoTooltip> = {
  title: "Shared/InfoTooltip",
  component: InfoTooltip,
  args: {
    children: "(+$1,500.00)",
    label: LABEL,
  },
  decorators: [
    (Story) => (
      <p className="p-12 font-mono text-sm text-muted-foreground">
        $3,300.00 <Story />
      </p>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof InfoTooltip>;

export const Closed: Story = {};

export const OpenOnHover: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.hover(within(canvasElement).getByRole("button"));
    // Checked straight away, with no waiting: the tooltip opens at once.
    await expect(popupText()).toBe(LABEL);
  },
};

export const Warning: Story = {
  args: { children: undefined, variant: "warning" },
};

export const WarningOpenOnHover: Story = {
  args: { children: undefined, variant: "warning" },
  play: async ({ canvasElement }) => {
    await userEvent.hover(within(canvasElement).getByRole("button"));
    await expect(popupText()).toBe(LABEL);
  },
};

export const OpenOnKeyboardFocus: Story = {
  play: async () => {
    await userEvent.tab();
    await expect(popupText()).toBe(LABEL);
  },
};
