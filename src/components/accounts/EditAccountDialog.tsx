"use client";

import { useState } from "react";

import { EDIT_ACCOUNT_DIALOG_COPY } from "@/components/accounts/EditAccountDialog.copy";
import { EditAccountDialogView } from "@/components/accounts/EditAccountDialogView";
import { parseTargetFloat } from "@/components/accounts/parse-target-float";
import {
  type ReconciliationAccount,
  ReconciliationAccountTier,
} from "@/lib/firebase/schema/reconciliation-accounts";

export interface EditAccountInput {
  name: string;
  /** Absent for an account without one; saving that removes a stored float. */
  targetFloat: number | undefined;
  tier: ReconciliationAccountTier;
}

export interface EditAccountDialogProps {
  account: ReconciliationAccount | undefined;
  onOpenChange: (open: boolean) => void;
  onSubmit: (id: string, data: EditAccountInput) => Promise<unknown>;
  open: boolean;
}

export function EditAccountDialog({
  account,
  onOpenChange,
  onSubmit,
  open,
}: EditAccountDialogProps) {
  const [name, setName] = useState(account?.name ?? "");
  const [targetFloat, setTargetFloat] = useState(
    account?.targetFloat !== undefined ? String(account.targetFloat) : "",
  );
  const savedTier = account?.tier ?? ReconciliationAccountTier.ShortTerm;
  const [tier, setTier] = useState(savedTier);
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [targetFloatError, setTargetFloatError] = useState<string | undefined>(
    undefined,
  );
  const [submitError, setSubmitError] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && isSubmitting) return;
    if (!nextOpen) {
      setNameError(undefined);
      setTargetFloatError(undefined);
      setSubmitError(undefined);
    }
    onOpenChange(nextOpen);
  }

  function handleTierChange(nextTier: ReconciliationAccountTier) {
    setTier(nextTier);
    setTargetFloatError(undefined);
  }

  function handleTargetFloatChange(value: string) {
    setTargetFloat(value);
    setTargetFloatError(undefined);
  }

  async function handleSubmit() {
    if (isSubmitting || account === undefined) return;
    setSubmitError(undefined);
    let valid = true;
    let validatedName = "";

    if (name.trim() === "") {
      setNameError(EDIT_ACCOUNT_DIALOG_COPY.nameRequiredError);
      valid = false;
    } else {
      setNameError(undefined);
      validatedName = name.trim();
    }

    const parsedTargetFloat = parseTargetFloat(targetFloat, tier);
    setTargetFloatError(parsedTargetFloat.error);
    if (parsedTargetFloat.error !== undefined) valid = false;

    if (!valid) return;

    setIsSubmitting(true);
    try {
      await onSubmit(account.id, {
        name: validatedName,
        targetFloat: parsedTargetFloat.value,
        tier,
      });
      handleOpenChange(false);
    } catch {
      setSubmitError(EDIT_ACCOUNT_DIALOG_COPY.submitError);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <EditAccountDialogView
      open={open}
      onOpenChange={handleOpenChange}
      name={name}
      onNameChange={setName}
      targetFloat={targetFloat}
      onTargetFloatChange={handleTargetFloatChange}
      tier={tier}
      onTierChange={handleTierChange}
      savedTier={savedTier}
      nameError={nameError}
      targetFloatError={targetFloatError}
      submitError={submitError}
      onSubmit={() => void handleSubmit()}
      isSubmitting={isSubmitting}
    />
  );
}
