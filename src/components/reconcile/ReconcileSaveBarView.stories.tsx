import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { ReconcileSaveBarView } from "./ReconcileSaveBarView";

const meta: Meta<typeof ReconcileSaveBarView> = {
  title: "Reconcile/ReconcileSaveBarView",
  component: ReconcileSaveBarView,
  args: { onSave: () => undefined },
};

export default meta;

type Story = StoryObj<typeof ReconcileSaveBarView>;

const savedAt = new Date("2026-11-30T18:00:00.000Z");

export const NotSaved: Story = {
  args: { isComplete: true },
};

export const Saved: Story = {
  args: { isComplete: true, savedAt },
};

export const UnsavedChanges: Story = {
  args: { hasUnsavedChanges: true, isComplete: true, savedAt },
};

export const ResultNowAvailable: Story = {
  args: { isComplete: true, resultNowAvailable: true, savedAt },
};

export const CanUpdateResult: Story = {
  args: { canUpdateResult: true, isComplete: true, savedAt },
};

export const Incomplete: Story = {
  args: { hasUnsavedChanges: true },
};

export const RemovesResult: Story = {
  args: { hasUnsavedChanges: true, removesResult: true, savedAt },
};

export const Saving: Story = {
  args: { hasUnsavedChanges: true, isComplete: true, isSaving: true },
};

export const SaveFailed: Story = {
  args: { hasUnsavedChanges: true, isComplete: true, saveFailed: true },
};

export const MustChoose: Story = {
  args: {
    hasUnsavedChanges: true,
    isComplete: true,
    mustChoose: true,
    savedAt,
  },
};

export const SaveConflicted: Story = {
  args: {
    hasUnsavedChanges: true,
    isComplete: true,
    saveConflicted: true,
    savedAt,
  },
};
