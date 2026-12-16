"use client";

import { useState } from "react";

import { NEW_SAVINGS_GOAL_DIALOG_COPY } from "@/components/savings-goals/NewSavingsGoalDialog.copy";
import { NewSavingsGoalDialogView } from "@/components/savings-goals/NewSavingsGoalDialogView";
import type { SavingsGoalKind } from "@/lib/firebase/schema/savings-goals";

export interface NewSavingsGoalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (
    name: string,
    targetAmount: number,
    kind: SavingsGoalKind,
  ) => Promise<unknown>;
}

export function NewSavingsGoalDialog({
  open,
  onOpenChange,
  onSubmit,
}: NewSavingsGoalDialogProps) {
  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [kind, setKind] = useState<SavingsGoalKind>("single");
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [targetAmountError, setTargetAmountError] = useState<
    string | undefined
  >(undefined);
  const [submitError, setSubmitError] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && isSubmitting) return;
    if (!nextOpen) {
      setName("");
      setTargetAmount("");
      setKind("single");
      setNameError(undefined);
      setTargetAmountError(undefined);
      setSubmitError(undefined);
    }
    onOpenChange(nextOpen);
  }

  async function handleSubmit() {
    if (isSubmitting) return;
    setSubmitError(undefined);
    let valid = true;

    if (name.trim() === "") {
      setNameError(NEW_SAVINGS_GOAL_DIALOG_COPY.nameError);
      valid = false;
    } else {
      setNameError(undefined);
    }

    const parsed = parseFloat(targetAmount);
    if (targetAmount.trim() === "" || isNaN(parsed) || parsed <= 0) {
      setTargetAmountError(NEW_SAVINGS_GOAL_DIALOG_COPY.targetAmountError);
      valid = false;
    } else {
      setTargetAmountError(undefined);
    }

    if (!valid) return;

    setIsSubmitting(true);
    try {
      await onSubmit(name.trim(), parsed, kind);
      handleOpenChange(false);
    } catch {
      setSubmitError(NEW_SAVINGS_GOAL_DIALOG_COPY.submitError);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <NewSavingsGoalDialogView
      open={open}
      onOpenChange={handleOpenChange}
      name={name}
      onNameChange={setName}
      targetAmount={targetAmount}
      onTargetAmountChange={setTargetAmount}
      kind={kind}
      onKindChange={setKind}
      nameError={nameError}
      targetAmountError={targetAmountError}
      submitError={submitError}
      onSubmit={() => void handleSubmit()}
      isSubmitting={isSubmitting}
    />
  );
}
