import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { AnnuityCard } from "@/components/annuities/AnnuityCard";
import { AnnuityMonthlyMode } from "@/lib/firebase/schema/annuities";

const meta: Meta<typeof AnnuityCard> = {
  component: AnnuityCard,
  title: "Annuities/AnnuityCard",
};

export default meta;
type Story = StoryObj<typeof AnnuityCard>;

const baseAnnuity = {
  id: "1",
  name: "Mortgage",
  monthlyAmount: 978.63,
  startDate: new Date("2020-01-01"),
  durationMonths: 360,
  monthlyMode: AnnuityMonthlyMode.PVDerived,
};

export const Default: Story = {
  args: {
    annuity: baseAnnuity,
  },
};

export const Selected: Story = {
  args: {
    annuity: baseAnnuity,
    isSelected: true,
  },
};

export const FlatMode: Story = {
  args: {
    annuity: { ...baseAnnuity, monthlyMode: AnnuityMonthlyMode.Flat },
  },
};

export const NoTerm: Story = {
  args: {
    annuity: {
      ...baseAnnuity,
      name: "Subscription",
      durationMonths: undefined,
      monthlyAmount: 15.99,
    },
  },
};

export const WithActions: Story = {
  args: {
    annuity: baseAnnuity,
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onEdit: () => {},
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onDelete: () => {},
  },
};

export const WithActionsSelected: Story = {
  args: {
    annuity: baseAnnuity,
    isSelected: true,
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onEdit: () => {},
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onDelete: () => {},
  },
};

export const PrincipalWithNoEndDate: Story = {
  args: {
    annuity: {
      ...baseAnnuity,
      name: "Endowment",
      annualRatePercent: 6,
      durationMonths: undefined,
      monthlyAmount: 600,
      presentValue: 120000,
    },
  },
};

export const WithPrincipal: Story = {
  args: {
    annuity: {
      ...baseAnnuity,
      // Far-future startDate pins monthsElapsed=0 so the displayed
      // principal ($350,000.00) stays stable for screenshot regression.
      startDate: new Date("2099-01-01"),
      annualRatePercent: 6,
      presentValue: 350000,
    },
  },
};
