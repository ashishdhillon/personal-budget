import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";

import {
  EDIT_SAVINGS_GOAL_DIALOG_COPY,
  GOAL_LEDGER_FIELD_COPY,
} from "@/components/savings-goals/copy";
import { EditSavingsGoalDialog } from "@/components/savings-goals/EditSavingsGoalDialog";
import { UnreadableLedgerError } from "@/lib/unreadable-ledger-error";

const meta: Meta<typeof EditSavingsGoalDialog> = {
  component: EditSavingsGoalDialog,
  title: "Savings Goals/EditSavingsGoalDialog",
  args: {
    goal: {
      id: "goal-1",
      ledgerId: "ledger-1",
      name: "Emergency Fund",
      targetAmount: 5000,
      fundedAmount: 1000,
      owedAmount: 0,
      priority: 1,
      kind: "single",
      purchases: [],
      closedPeriods: [],
    },
    onSave: () => Promise.resolve(),
  },
};

export default meta;
type Story = StoryObj<typeof EditSavingsGoalDialog>;

export const Default: Story = {};

export const HighPriority: Story = {
  args: {
    goal: {
      id: "goal-2",
      ledgerId: "ledger-1",
      name: "Vacation",
      targetAmount: 2000,
      fundedAmount: 500,
      owedAmount: 0,
      priority: 2,
      kind: "single",
      purchases: [],
      closedPeriods: [],
    },
  },
};

/** A goal with $400 spent of its $3,000 target, for the spending notes. */
const partlySpentGoal = {
  id: "goal-3",
  ledgerId: "ledger-1",
  name: "Vacation",
  targetAmount: 3000,
  fundedAmount: 900,
  owedAmount: 0,
  priority: 2,
  kind: "multi" as const,
  purchases: [
    { id: "p1", amount: 400, date: "2026-03-09", transactionId: "tx-1" },
  ],
  closedPeriods: [],
};

/** Opens the dialog and types a new target. */
async function typeTarget(canvasElement: HTMLElement, target: string) {
  const page = within(canvasElement.ownerDocument.body);
  await userEvent.click(
    page.getByRole("button", {
      name: EDIT_SAVINGS_GOAL_DIALOG_COPY.editGoalButton,
    }),
  );
  const input = await page.findByLabelText(
    EDIT_SAVINGS_GOAL_DIALOG_COPY.targetAmountLabel,
  );
  await userEvent.clear(input);
  await userEvent.type(input, target);
  return page;
}

/** A target equal to what was spent: the spending meets it. */
export const TargetMeetsSpending: Story = {
  args: { goal: partlySpentGoal, showTriggerLabel: true },
  play: async ({ canvasElement }) => {
    const page = await typeTarget(canvasElement, "400");
    await expect(
      page.getByText(
        EDIT_SAVINGS_GOAL_DIALOG_COPY.targetOutcome["spent-meets-target"](
          "$400.00",
        ),
      ),
    ).toBeVisible();
  },
};

/** A target below what was spent: the spending is more than it. */
export const TargetBelowSpending: Story = {
  args: { goal: partlySpentGoal, showTriggerLabel: true },
  play: async ({ canvasElement }) => {
    const page = await typeTarget(canvasElement, "250");
    await expect(
      page.getByText(
        EDIT_SAVINGS_GOAL_DIALOG_COPY.targetOutcome["spent-past-target"](
          "$400.00",
        ),
      ),
    ).toBeVisible();
  },
};

export const WithLedgerChoice: Story = {
  args: {
    ledgers: [
      { id: "ledger-1", name: "Emergency Fund" },
      { id: "ledger-2", name: "Travel" },
    ],
    showTriggerLabel: true,
  },
};

/** A move refused because the goal's ledger has a record that can't be read. */
export const MoveRefused: Story = {
  args: {
    ...WithLedgerChoice.args,
    onSave: () => Promise.reject(new UnreadableLedgerError("ledger-1")),
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    await userEvent.click(
      page.getByRole("button", {
        name: EDIT_SAVINGS_GOAL_DIALOG_COPY.editGoalButton,
      }),
    );
    await userEvent.selectOptions(
      await page.findByLabelText(GOAL_LEDGER_FIELD_COPY.label),
      "ledger-2",
    );
    await userEvent.click(
      page.getByRole("button", {
        name: EDIT_SAVINGS_GOAL_DIALOG_COPY.saveButton,
      }),
    );
    await expect(await page.findByRole("alert")).toHaveTextContent(
      EDIT_SAVINGS_GOAL_DIALOG_COPY.unreadableLedgerError,
    );
  },
};
