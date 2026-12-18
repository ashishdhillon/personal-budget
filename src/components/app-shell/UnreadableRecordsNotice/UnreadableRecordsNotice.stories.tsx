import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { UnreadableRecordsNoticeView } from "@/components/app-shell/UnreadableRecordsNotice/UnreadableRecordsNotice";

const meta: Meta<typeof UnreadableRecordsNoticeView> = {
  component: UnreadableRecordsNoticeView,
  title: "App Shell/UnreadableRecordsNotice",
  parameters: {
    layout: "fullscreen",
  },
};

export default meta;
type Story = StoryObj<typeof UnreadableRecordsNoticeView>;

export const OneRecord: Story = {
  args: { count: 1 },
};

export const SeveralRecords: Story = {
  args: { count: 3 },
};

export const NoneUnreadable: Story = {
  args: { count: 0 },
};
