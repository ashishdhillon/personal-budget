import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ReconcileSavedElsewhereView } from "@/components/reconcile/ReconcileSavedElsewhereView";

const meta: Meta<typeof ReconcileSavedElsewhereView> = {
  title: "Reconcile/ReconcileSavedElsewhereView",
  component: ReconcileSavedElsewhereView,
  args: {
    changes: [
      { entered: 5500, id: "checking", label: "Checking", saved: 6300 },
      { entered: undefined, id: "gym", label: "Gym", saved: 45 },
    ],
    onKeepEdits: () => undefined,
    onUseSaved: () => undefined,
  },
};

export default meta;

type Story = StoryObj<typeof ReconcileSavedElsewhereView>;

export const WithSaveTime: Story = {
  args: { savedAt: new Date("2026-11-30T18:00:00.000Z") },
};

export const WithoutSaveTime: Story = {};

export const SaveUnconfirmed: Story = {
  args: {
    savedAt: new Date("2026-11-30T18:00:00.000Z"),
    saveUnconfirmed: true,
  },
};
