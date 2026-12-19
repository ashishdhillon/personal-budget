import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { PageBreadcrumb } from "@/components/breadcrumb/PageBreadcrumb/PageBreadcrumb";

const meta = {
  title: "Shared/PageBreadcrumb",
  component: PageBreadcrumb,
  args: {
    ancestors: [{ href: "/ledgers", label: "Ledgers" }],
    current: "Everyday Spending",
  },
} satisfies Meta<typeof PageBreadcrumb>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const TopLevelPage: Story = {
  args: { ancestors: undefined, current: "Ledgers" },
};

export const AncestorOnly: Story = {
  args: {
    ancestors: [{ href: "/goals", label: "Goals" }],
    current: undefined,
  },
};

export const SeveralAncestors: Story = {
  args: {
    ancestors: [
      { href: "/ledgers", label: "Ledgers" },
      { href: "/ledgers/house", label: "House" },
    ],
  },
};

export const LongNameAtPhoneWidth: Story = {
  args: {
    current:
      "Emergency repairs, appliances and everything else the house needs this year",
  },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
};
