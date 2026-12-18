"use client";

import { Pencil } from "lucide-react";
import { useState } from "react";

import { EDIT_SAVINGS_GOAL_DIALOG_COPY } from "@/components/savings-goals/copy";
import { GoalFieldWarning } from "@/components/savings-goals/GoalFieldWarning";
import { GoalFormField } from "@/components/savings-goals/GoalFormField";
import {
  GoalLedgerField,
  type GoalLedgerOption,
} from "@/components/savings-goals/GoalLedgerField";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { FundedSavingsGoal } from "@/lib/firebase/schema/savings-goals";
import { currencyFormatter } from "@/lib/formatters";
import { computeGoalProgress, targetChangeOutcome } from "@/lib/goal-progress";
import { UnreadableLedgerError } from "@/lib/unreadable-ledger-error";

export interface EditSavingsGoalData {
  name: string;
  targetAmount: number;
  /** The goal's ledger: its own unless it was moved to another. */
  ledgerId: string;
}

export interface EditSavingsGoalDialogProps {
  goal: FundedSavingsGoal;
  /** Ledgers the goal can move to; leave out to keep the goal where it is. */
  ledgers?: GoalLedgerOption[];
  /** Name the trigger "Edit goal" in words rather than with an icon only. */
  showTriggerLabel?: boolean;
  onSave: (id: string, data: EditSavingsGoalData) => Promise<void>;
}

export function EditSavingsGoalDialog({
  goal,
  ledgers,
  showTriggerLabel = false,
  onSave,
}: EditSavingsGoalDialogProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(goal.name);
  const [ledgerId, setLedgerId] = useState(goal.ledgerId);
  const [targetAmountRaw, setTargetAmountRaw] = useState(
    String(goal.targetAmount),
  );
  const [nameError, setNameError] = useState<string | undefined>();
  const [targetAmountError, setTargetAmountError] = useState<
    string | undefined
  >();
  const [submitError, setSubmitError] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const nameInputId = `edit-goal-name-${goal.id}`;
  const targetAmountInputId = `edit-goal-target-${goal.id}`;

  // Say what a changed target would make of the goal before it is saved.
  const typedTarget = Number(targetAmountRaw);
  const outcome =
    targetAmountRaw.trim() !== "" &&
    typedTarget > 0 &&
    typedTarget !== goal.targetAmount
      ? targetChangeOutcome(goal, typedTarget)
      : undefined;
  const { spentAmount } = computeGoalProgress(goal);
  const spent = currencyFormatter.format(spentAmount);

  const resetForm = () => {
    setName(goal.name);
    setLedgerId(goal.ledgerId);
    setTargetAmountRaw(String(goal.targetAmount));
    setIsSubmitting(false);
    setNameError(undefined);
    setTargetAmountError(undefined);
    setSubmitError(undefined);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && isSubmitting) return;
    // Reset on open as well as close, so the form always starts from the
    // current props (e.g. after a save updates the parent's data).
    resetForm();
    setOpen(nextOpen);
  };

  const handleCancel = () => {
    handleOpenChange(false);
  };

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setSubmitError(undefined);

    let valid = true;

    const trimmedName = name.trim();
    if (!trimmedName) {
      setNameError(EDIT_SAVINGS_GOAL_DIALOG_COPY.nameRequired);
      valid = false;
    } else {
      setNameError(undefined);
    }

    const parsedTarget = Number(targetAmountRaw);
    if (
      targetAmountRaw.trim() === "" ||
      isNaN(parsedTarget) ||
      parsedTarget <= 0
    ) {
      setTargetAmountError(EDIT_SAVINGS_GOAL_DIALOG_COPY.targetAmountInvalid);
      valid = false;
    } else {
      setTargetAmountError(undefined);
    }

    if (!valid) return;

    setIsSubmitting(true);
    try {
      await onSave(goal.id, {
        name: trimmedName,
        targetAmount: parsedTarget,
        ledgerId,
      });
      resetForm();
      setOpen(false);
    } catch (error) {
      setSubmitError(
        error instanceof UnreadableLedgerError
          ? EDIT_SAVINGS_GOAL_DIALOG_COPY.unreadableLedgerError
          : EDIT_SAVINGS_GOAL_DIALOG_COPY.submitError,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          showTriggerLabel ? (
            <Button type="button" variant="outline" />
          ) : (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`${EDIT_SAVINGS_GOAL_DIALOG_COPY.editButton} ${goal.name}`}
            />
          )
        }
      >
        <Pencil aria-hidden="true" />
        {showTriggerLabel && EDIT_SAVINGS_GOAL_DIALOG_COPY.editGoalButton}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{EDIT_SAVINGS_GOAL_DIALOG_COPY.dialogTitle}</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            void handleSubmit(e);
          }}
          noValidate
          className="flex flex-col gap-4"
        >
          <GoalFormField
            id={nameInputId}
            label={EDIT_SAVINGS_GOAL_DIALOG_COPY.nameLabel}
            type="text"
            value={name}
            onValueChange={setName}
            placeholder={EDIT_SAVINGS_GOAL_DIALOG_COPY.namePlaceholder}
            error={nameError}
          />
          <GoalFormField
            id={targetAmountInputId}
            label={EDIT_SAVINGS_GOAL_DIALOG_COPY.targetAmountLabel}
            type="number"
            min="0.01"
            step="0.01"
            value={targetAmountRaw}
            onValueChange={setTargetAmountRaw}
            placeholder={EDIT_SAVINGS_GOAL_DIALOG_COPY.targetAmountPlaceholder}
            error={targetAmountError}
          />
          {outcome === "excess-funding" && (
            <GoalFieldWarning className="-mt-2">
              {EDIT_SAVINGS_GOAL_DIALOG_COPY.targetOutcome[outcome]}
            </GoalFieldWarning>
          )}
          {outcome === "fully-spent" && (
            <p className="-mt-2 text-xs text-muted-foreground">
              {typedTarget === spentAmount
                ? EDIT_SAVINGS_GOAL_DIALOG_COPY.targetOutcome[
                    "spent-meets-target"
                  ](spent)
                : EDIT_SAVINGS_GOAL_DIALOG_COPY.targetOutcome[
                    "spent-past-target"
                  ](spent)}
            </p>
          )}
          {ledgers !== undefined && (
            <GoalLedgerField
              ledgers={ledgers}
              currentLedgerId={goal.ledgerId}
              value={ledgerId}
              isLocked={goal.purchases.length > 0}
              onChange={setLedgerId}
            />
          )}
          {submitError !== undefined && (
            <p role="alert" className="text-sm text-destructive">
              {submitError}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={isSubmitting}
            >
              {EDIT_SAVINGS_GOAL_DIALOG_COPY.cancelButton}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {EDIT_SAVINGS_GOAL_DIALOG_COPY.saveButton}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
