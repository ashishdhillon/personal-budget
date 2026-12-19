import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { DataBackupCard } from "@/components/profile/DataBackupCard";
import { DataExportTooLargeError } from "@/lib/data-export/format";

const meta: Meta<typeof DataBackupCard> = {
  args: { onRestore: () => Promise.resolve() },
  component: DataBackupCard,
  title: "Profile/DataBackupCard",
};

export default meta;
type Story = StoryObj<typeof DataBackupCard>;

/** Click the button to see the note naming the downloaded file. */
export const Default: Story = {
  args: {
    onExport: () =>
      Promise.resolve("personal-budget-export-2026-12-16-1432.json"),
  },
};

/** Click the button to see the in-progress state; it never finishes. */
export const Exporting: Story = {
  args: {
    onExport: () => new Promise(() => undefined),
  },
};

/** Click the button to see the error for an export too large to serve. */
export const ExportTooLarge: Story = {
  args: {
    onExport: () => Promise.reject(new DataExportTooLargeError()),
  },
};

/** Click the button to see the error the card shows when the export fails. */
export const ExportFails: Story = {
  args: {
    onExport: () => Promise.reject(new Error("offline")),
  },
};
