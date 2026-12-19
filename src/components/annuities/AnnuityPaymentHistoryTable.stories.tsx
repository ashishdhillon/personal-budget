import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { AnnuityPaymentHistoryTable } from "@/components/annuities/AnnuityPaymentHistoryTable";
import { AnnuityMonthlyMode } from "@/lib/firebase/schema/annuities";

const meta: Meta<typeof AnnuityPaymentHistoryTable> = {
  component: AnnuityPaymentHistoryTable,
  title: "Annuities/AnnuityPaymentHistoryTable",
};

export default meta;
type Story = StoryObj<typeof AnnuityPaymentHistoryTable>;

export const Default: Story = {
  args: {
    annuity: {
      id: "1",
      name: "Mortgage",
      monthlyAmount: 978.63,
      startDate: new Date("2020-01-01"),
      durationMonths: 360,
      monthlyMode: AnnuityMonthlyMode.PVDerived,
    },
    payments: [],
  },
};

export const NoEndDate: Story = {
  args: {
    annuity: {
      id: "2",
      name: "Endowment",
      annualRatePercent: 6,
      durationMonths: undefined,
      monthlyAmount: 600,
      monthlyMode: AnnuityMonthlyMode.PVDerived,
      presentValue: 120000,
      startDate: new Date("2026-01-01"),
    },
    payments: [
      { id: "p1", amount: 600, date: new Date(2026, 0, 15) },
      { id: "p2", amount: 600, date: new Date(2026, 1, 15) },
    ],
  },
};
