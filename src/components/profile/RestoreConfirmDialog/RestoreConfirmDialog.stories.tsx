import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, screen, userEvent } from "storybook/test";

import { RestoreConfirmDialog } from "@/components/profile/RestoreConfirmDialog";
import { RESTORE_CONFIRM_COPY } from "@/components/profile/RestoreConfirmDialog/RestoreConfirmDialog.copy";

const EXPORT_FILENAME = "personal-budget-export-2026-12-16-1432.json";

// The dialog renders in a portal, outside the story's canvas.
async function clickExportFirst() {
  await userEvent.click(
    await screen.findByRole("button", {
      name: RESTORE_CONFIRM_COPY.exportFirstButton,
    }),
  );
}

const meta: Meta<typeof RestoreConfirmDialog> = {
  args: {
    exportedAt: "Dec 16, 2026, 10:00 AM",
    onCancel: () => undefined,
    onConfirm: () => undefined,
  },
  component: RestoreConfirmDialog,
  title: "Profile/RestoreConfirmDialog",
};

export default meta;
type Story = StoryObj<typeof RestoreConfirmDialog>;

export const Default: Story = {
  args: {
    onExport: () => Promise.resolve(EXPORT_FILENAME),
  },
};

/** After Export current data first: the note names the downloaded file. */
export const Exported: Story = {
  args: {
    onExport: () => Promise.resolve(EXPORT_FILENAME),
  },
  play: async () => {
    await clickExportFirst();
    await expect(
      await screen.findByText(RESTORE_CONFIRM_COPY.exported(EXPORT_FILENAME)),
    ).toBeVisible();
  },
};

/** While the export runs, confirming stays disabled. */
export const Exporting: Story = {
  args: {
    onExport: () => new Promise(() => undefined),
  },
  play: async () => {
    await clickExportFirst();
    await expect(
      await screen.findByRole("button", {
        name: RESTORE_CONFIRM_COPY.confirmButton,
      }),
    ).toBeDisabled();
  },
};

export const ExportFails: Story = {
  args: {
    onExport: () => Promise.reject(new Error("offline")),
  },
  play: async () => {
    await clickExportFirst();
    await expect(
      await screen.findByText(RESTORE_CONFIRM_COPY.exportError),
    ).toBeVisible();
  },
};
