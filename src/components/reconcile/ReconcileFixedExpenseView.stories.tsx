import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ReconcileFixedExpenseView } from "@/components/reconcile/ReconcileFixedExpenseView";

const meta: Meta<typeof ReconcileFixedExpenseView> = {
  component: ReconcileFixedExpenseView,
  title: "Reconcile/ReconcileFixedExpenseView",
  decorators: [
    (Story) => (
      <ul className="max-w-md">
        <Story />
      </ul>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof ReconcileFixedExpenseView>;

export const Default: Story = {
  args: {
    amount: 1800,
    name: "Rent",
    onEdit: () => undefined,
  },
};
