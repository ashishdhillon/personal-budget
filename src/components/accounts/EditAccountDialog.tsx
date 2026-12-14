"use client";

import { useState } from "react";

import {
  type ReconciliationAccount,
  ReconciliationAccountTier,
} from "@/lib/firebase/schema/reconciliation-accounts";
import { CASH_TIERS } from "@/lib/reconciliation/cash-tiers";

import { EDIT_ACCOUNT_DIALOG_COPY } from "./EditAccountDialog.copy";
import { EditAccountDialogView } from "./EditAccountDialogView";

export interface EditAccountInput {
  name: string;
  /** Absent for a type that has no target float. */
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

  async function handleSubmit() {
    if (isSubmitting || account === undefined) return;
    setSubmitError(undefined);
    let valid = true;
    let validatedName = "";
    let parsedTargetFloat: number | undefined;

    if (name.trim() === "") {
      setNameError(EDIT_ACCOUNT_DIALOG_COPY.nameRequiredError);
      valid = false;
    } else {
      setNameError(undefined);
      validatedName = name.trim();
    }

    if (CASH_TIERS.has(tier)) {
      if (targetFloat.trim() === "") {
        setTargetFloatError(EDIT_ACCOUNT_DIALOG_COPY.targetFloatRequiredError);
        valid = false;
      } else {
        const parsed = parseFloat(targetFloat);
        if (isNaN(parsed) || parsed <= 0) {
          setTargetFloatError(EDIT_ACCOUNT_DIALOG_COPY.targetFloatInvalidError);
          valid = false;
        } else {
          setTargetFloatError(undefined);
          parsedTargetFloat = parsed;
        }
      }
    }

    if (!valid) return;

    setIsSubmitting(true);
    try {
      await onSubmit(account.id, {
        name: validatedName,
        targetFloat: parsedTargetFloat,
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
      onTargetFloatChange={setTargetFloat}
      tier={tier}
      onTierChange={setTier}
      savedTier={savedTier}
      nameError={nameError}
      targetFloatError={targetFloatError}
      submitError={submitError}
      onSubmit={() => void handleSubmit()}
      isSubmitting={isSubmitting}
    />
  );
}
