"use client";

import { ChevronDown, ChevronUp, MoreHorizontal } from "lucide-react";

import {
  SAVINGS_GOAL_LIST_COPY,
  SAVINGS_GOAL_LIST_ITEM_COPY,
} from "@/components/savings-goals/copy";
import {
  DropdownMenuItem,
  DropdownMenuPopup,
  DropdownMenuPortal,
  DropdownMenuPositioner,
  DropdownMenuRoot,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { FundedSavingsGoal } from "@/lib/firebase/schema/savings-goals";

export interface SavingsGoalActionsMenuProps {
  goal: FundedSavingsGoal;
  /** The goal ranked just below this one; none for the last goal. */
  nextGoalId: string | undefined;
  onDeleteMenuClick: () => void;
  onReorder: (goalId: string, swapWithId: string) => void;
  /** Holds the menu open or closed; leave it out to let the trigger decide. */
  open?: boolean;
  /** The goal ranked just above this one; none for the first goal. */
  prevGoalId: string | undefined;
  /**
   * A swap is still saving: both move items are disabled, so a second click
   * can't send a second swap that undoes the first (#864).
   */
  reorderDisabled?: boolean;
}

/**
 * A goal row's ⋯ menu: move up, move down and delete. Reordering lives here
 * so the goals table's pinned actions column stays narrow (#826). The first
 * and last goals keep the move items, disabled, so the menu's shape doesn't
 * change.
 */
export function SavingsGoalActionsMenu({
  goal,
  nextGoalId,
  onDeleteMenuClick,
  onReorder,
  open,
  prevGoalId,
  reorderDisabled = false,
}: SavingsGoalActionsMenuProps) {
  const swapUpWithId = reorderDisabled ? undefined : prevGoalId;
  const swapDownWithId = reorderDisabled ? undefined : nextGoalId;

  return (
    <DropdownMenuRoot open={open}>
      <DropdownMenuTrigger
        aria-label={SAVINGS_GOAL_LIST_ITEM_COPY.overflowMenuLabel}
        className="inline-flex size-8 items-center justify-center rounded-md hover:bg-muted"
      >
        <MoreHorizontal className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuPortal>
        <DropdownMenuPositioner align="end">
          {/* Hand focus back to the ⋯ button only after a keyboard close. A
              focused button keeps the row's actions shown, and after a click
              outside they should hide like any hover-out (#826 UAT). */}
          <DropdownMenuPopup
            finalFocus={(closeType) => closeType === "keyboard"}
          >
            <DropdownMenuItem
              aria-label={`${SAVINGS_GOAL_LIST_COPY.moveUpButton} ${goal.name}`}
              className="gap-2"
              disabled={swapUpWithId === undefined}
              onClick={() => {
                if (swapUpWithId !== undefined) {
                  onReorder(goal.id, swapUpWithId);
                }
              }}
            >
              <ChevronUp aria-hidden="true" className="size-4" />
              {SAVINGS_GOAL_LIST_COPY.moveUpButton}
            </DropdownMenuItem>
            <DropdownMenuItem
              aria-label={`${SAVINGS_GOAL_LIST_COPY.moveDownButton} ${goal.name}`}
              className="gap-2"
              disabled={swapDownWithId === undefined}
              onClick={() => {
                if (swapDownWithId !== undefined) {
                  onReorder(goal.id, swapDownWithId);
                }
              }}
            >
              <ChevronDown aria-hidden="true" className="size-4" />
              {SAVINGS_GOAL_LIST_COPY.moveDownButton}
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-destructive hover:bg-destructive/10 data-[highlighted]:bg-destructive/10"
              onClick={onDeleteMenuClick}
            >
              {SAVINGS_GOAL_LIST_ITEM_COPY.deleteMenuLabel}
            </DropdownMenuItem>
          </DropdownMenuPopup>
        </DropdownMenuPositioner>
      </DropdownMenuPortal>
    </DropdownMenuRoot>
  );
}
