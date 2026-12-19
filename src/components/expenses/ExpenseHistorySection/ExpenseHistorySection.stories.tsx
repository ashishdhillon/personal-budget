import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ExpenseHistorySection } from "@/components/expenses/ExpenseHistorySection";

const meta: Meta<typeof ExpenseHistorySection> = {
  component: ExpenseHistorySection,
  title: "Expenses/ExpenseHistorySection",
  args: {
    history: {
      average: 131.36,
      months: [
        { amount: 130, estimated: false, month: "2026-11" },
        {
          amount: 110,
          estimated: true,
          month: "2026-10",
          recordedName: "Electric",
        },
        {
          amount: 148.2,
          estimated: false,
          month: "2026-09",
          recordedName: "Electric",
        },
        { amount: 171.65, estimated: false, month: "2026-08" },
        { amount: 163.4, estimated: false, month: "2026-07" },
        { estimated: false, month: "2026-06" },
        { amount: 96.1, estimated: false, month: "2026-05" },
        { amount: 110, estimated: true, month: "2026-04" },
        { amount: 104.75, estimated: false, month: "2026-03" },
        { amount: 127.3, estimated: false, month: "2026-02" },
        { amount: 109.5, estimated: false, month: "2026-01" },
        { estimated: false, month: "2025-12" },
      ],
    },
  },
};

export default meta;
type Story = StoryObj<typeof ExpenseHistorySection>;

export const Populated: Story = {};

export const Loading: Story = { args: { history: undefined } };

export const LoadError: Story = {
  args: { hasError: true, history: undefined },
};

export const Empty: Story = {
  args: { history: { months: [{ estimated: false, month: "2026-11" }] } },
};

export const ChargedToACard: Story = {
  args: {
    isChargedToCard: true,
    history: { months: [{ estimated: false, month: "2026-11" }] },
  },
};
