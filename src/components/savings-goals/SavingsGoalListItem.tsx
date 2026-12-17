"use client";

import { ChevronDown, ChevronUp, MoreHorizontal } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { GOAL_OVERSPENT_BAR_COPY } from "@/components/goals/copy";
import { GoalCashCapWarning } from "@/components/goals/GoalCashCapWarning";
import { InfoTooltip } from "@/components/info-tooltip";
import {
  SAVINGS_GOAL_LIST_COPY,
  SAVINGS_GOAL_LIST_ITEM_COPY,
} from "@/components/savings-goals/copy";
import { EditSavingsGoalDialog } from "@/components/savings-goals/EditSavingsGoalDialog";
import {
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogPopup,
  AlertDialogPortal,
  AlertDialogRoot,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Bar } from "@/components/ui/bar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenuItem,
  DropdownMenuPopup,
  DropdownMenuPortal,
  DropdownMenuPositioner,
  DropdownMenuRoot,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { FundedSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import {
  computeGoalProgress,
  goalBarSegments,
  isTargetAboveCashCap,
} from "@/lib/goal-progress";
import { cn } from "@/lib/utils";

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

const PROGRESS_LABEL = "whitespace-nowrap font-mono text-xs";
const OVERSPENT_TEXT = "font-medium text-amber-700 dark:text-amber-400";

export interface SavingsGoalListItemViewProps {
  /** The ledger's cash cap: a target above it shows a warning. */
  cashCap?: number;
  goal: FundedSavingsGoal;
  deleteDialogOpen: boolean;
  dropdownOpen?: boolean;
  isFirst: boolean;
  isLast: boolean;
  prevGoalId: string | undefined;
  nextGoalId: string | undefined;
  onDeleteDialogOpenChange: (open: boolean) => void;
  onDeleteMenuClick: () => void;
  onDeleteConfirm: () => void;
  onEdit: (
    id: string,
    data: { name: string; targetAmount: number },
  ) => Promise<void>;
  onReorder: (goalId: string, swapWithId: string) => void;
}

export function SavingsGoalListItemView({
  cashCap,
  goal,
  deleteDialogOpen,
  dropdownOpen,
  isFirst,
  isLast,
  prevGoalId,
  nextGoalId,
  onDeleteDialogOpenChange,
  onDeleteMenuClick,
  onDeleteConfirm,
  onEdit,
  onReorder,
}: SavingsGoalListItemViewProps) {
  const progress = computeGoalProgress(goal);
  const { coveredAmount, fundedPercent, standing } = progress;
  const isOverspent = standing === "overspent";
  const segments = goalBarSegments(progress, goal.targetAmount);
  const progressLabel =
    standing === "funded"
      ? SAVINGS_GOAL_LIST_ITEM_COPY.fundedLabel
      : `${fundedPercent.toString()}%`;

  return (
    <tr className="border-b last:border-b-0">
      <td className="px-4 py-3 text-center font-mono text-sm text-muted-foreground">
        {goal.priority}
      </td>
      <td className="px-4 py-3 font-medium">{goal.name}</td>
      <td className="px-4 py-3 text-right font-mono text-sm">
        <span className="inline-flex items-center justify-end gap-1">
          {isTargetAboveCashCap(goal.targetAmount, cashCap) && (
            <GoalCashCapWarning cashCap={cashCap} />
          )}
          {currencyFormatter.format(goal.targetAmount)}
        </span>
      </td>
      <td className="px-4 py-3 text-right font-mono text-sm">
        {currencyFormatter.format(coveredAmount)}
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <Bar
            value={segments.funded}
            overspent={segments.overspent}
            aria-valuetext={
              isOverspent
                ? GOAL_OVERSPENT_BAR_COPY.valueText(
                    currencyFormatter.format(progress.overTargetAmount),
                  )
                : undefined
            }
            className="min-w-12 max-w-24"
          />
          {isOverspent ? (
            <InfoTooltip
              label={GOAL_OVERSPENT_BAR_COPY.hint}
              variant="warning"
              className={cn(PROGRESS_LABEL, OVERSPENT_TEXT)}
            >
              <span>{SAVINGS_GOAL_LIST_ITEM_COPY.overspentLabel}</span>
            </InfoTooltip>
          ) : (
            <span className={cn(PROGRESS_LABEL, "text-muted-foreground")}>
              {progressLabel}
            </span>
          )}
        </div>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-1">
          {!isFirst && prevGoalId !== undefined && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`${SAVINGS_GOAL_LIST_COPY.moveUpButton} ${goal.name}`}
              onClick={() => {
                onReorder(goal.id, prevGoalId);
              }}
            >
              <ChevronUp aria-hidden="true" />
            </Button>
          )}
          {!isLast && nextGoalId !== undefined && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`${SAVINGS_GOAL_LIST_COPY.moveDownButton} ${goal.name}`}
              onClick={() => {
                onReorder(goal.id, nextGoalId);
              }}
            >
              <ChevronDown aria-hidden="true" />
            </Button>
          )}
          <EditSavingsGoalDialog goal={goal} onSave={onEdit} />
          <DropdownMenuRoot open={dropdownOpen}>
            <DropdownMenuTrigger
              aria-label={SAVINGS_GOAL_LIST_ITEM_COPY.overflowMenuLabel}
              className="inline-flex size-8 items-center justify-center rounded-md hover:bg-muted"
            >
              <MoreHorizontal className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuPortal>
              <DropdownMenuPositioner align="end">
                <DropdownMenuPopup>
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
          <AlertDialogRoot
            open={deleteDialogOpen}
            onOpenChange={onDeleteDialogOpenChange}
          >
            <AlertDialogPortal>
              <AlertDialogBackdrop />
              <AlertDialogPopup>
                <AlertDialogTitle>
                  {SAVINGS_GOAL_LIST_ITEM_COPY.deleteConfirmTitle}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {SAVINGS_GOAL_LIST_ITEM_COPY.deleteConfirmDescription}
                </AlertDialogDescription>
                <div className="mt-6 flex justify-end gap-3">
                  <AlertDialogClose>
                    {SAVINGS_GOAL_LIST_ITEM_COPY.deleteCancelButton}
                  </AlertDialogClose>
                  <Button variant="destructive" onClick={onDeleteConfirm}>
                    {SAVINGS_GOAL_LIST_ITEM_COPY.deleteConfirmButton}
                  </Button>
                </div>
              </AlertDialogPopup>
            </AlertDialogPortal>
          </AlertDialogRoot>
        </div>
      </td>
    </tr>
  );
}

interface SavingsGoalListItemProps {
  cashCap?: number;
  goal: FundedSavingsGoal;
  isFirst: boolean;
  isLast: boolean;
  prevGoalId: string | undefined;
  nextGoalId: string | undefined;
  onDelete: (id: string) => void;
  onEdit: (
    id: string,
    data: { name: string; targetAmount: number },
  ) => Promise<void>;
  onReorder: (goalId: string, swapWithId: string) => Promise<void>;
}

export function SavingsGoalListItem({
  cashCap,
  goal,
  isFirst,
  isLast,
  prevGoalId,
  nextGoalId,
  onDelete,
  onEdit,
  onReorder,
}: SavingsGoalListItemProps) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  function handleDeleteMenuClick() {
    setDeleteDialogOpen(true);
  }

  function handleDeleteConfirm() {
    setDeleteDialogOpen(false);
    onDelete(goal.id);
  }

  async function handleReorder(goalId: string, swapWithId: string) {
    try {
      await onReorder(goalId, swapWithId);
    } catch {
      toast.error(SAVINGS_GOAL_LIST_ITEM_COPY.reorderFailedToast);
    }
  }

  return (
    <SavingsGoalListItemView
      cashCap={cashCap}
      goal={goal}
      deleteDialogOpen={deleteDialogOpen}
      isFirst={isFirst}
      isLast={isLast}
      prevGoalId={prevGoalId}
      nextGoalId={nextGoalId}
      onDeleteDialogOpenChange={setDeleteDialogOpen}
      onDeleteMenuClick={handleDeleteMenuClick}
      onDeleteConfirm={handleDeleteConfirm}
      onEdit={onEdit}
      onReorder={(goalId, swapWithId) => {
        void handleReorder(goalId, swapWithId);
      }}
    />
  );
}
