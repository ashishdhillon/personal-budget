import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { PageContainer } from "@/components/app-shell/PageContainer/PageContainer";

const meta = {
  title: "Shared/PageContainer",
  component: PageContainer,
  parameters: { layout: "fullscreen" },
  args: {
    children: (
      <div className="rounded-xl border bg-card p-4 text-sm">Page content</div>
    ),
  },
} satisfies Meta<typeof PageContainer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithSections: Story = {
  args: {
    className: "flex flex-col gap-6",
    children: (
      <>
        <div className="rounded-xl border bg-card p-4 text-sm">
          First section
        </div>
        <div className="rounded-xl border bg-card p-4 text-sm">
          Second section
        </div>
      </>
    ),
  },
};
