import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { RestoreDataSection } from "@/components/profile/RestoreDataSection";
import { DataRestoreError } from "@/lib/data-export/restore-error";

const meta: Meta<typeof RestoreDataSection> = {
  args: {
    onExport: () =>
      Promise.resolve("personal-budget-export-2026-12-16-1432.json"),
  },
  component: RestoreDataSection,
  title: "Profile/RestoreDataSection",
};

export default meta;
type Story = StoryObj<typeof RestoreDataSection>;

/** Choose an export file to see the confirmation, then confirm it. */
export const Default: Story = {
  args: {
    onRestore: () => Promise.resolve(),
  },
};

/** Choose a valid export and confirm to see the server refuse it. */
export const ServerRefuses: Story = {
  args: {
    onRestore: () => Promise.reject(new DataRestoreError("unstorable")),
  },
};
