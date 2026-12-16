"use client";

import { useState } from "react";

import { CREATE_ACCOUNT_DIALOG_COPY } from "@/components/accounts/copy";
import { CreateAccountDialogView } from "@/components/accounts/CreateAccountDialogView";
import {
  type ParsedTargetFloat,
  parseTargetFloat,
} from "@/components/accounts/parse-target-float";
import type { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";

export type { CreateAccountDialogViewProps } from "@/components/accounts/CreateAccountDialogView";
export { CreateAccountDialogView } from "@/components/accounts/CreateAccountDialogView";

export interface CreateAccountInput {
  name: string;
  type: ReconciliationAccountTier;
  /** Absent for a Long-term account without one. */
  targetFloat: number | undefined;
}

export interface CreateAccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: CreateAccountInput) => Promise<unknown>;
}

export function CreateAccountDialog({
  open,
  onOpenChange,
  onSubmit,
}: CreateAccountDialogProps) {
  const [name, setName] = useState("");
  const [accountType, setAccountType] = useState<
    ReconciliationAccountTier | undefined
  >(undefined);
  const [targetFloat, setTargetFloat] = useState("");
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [accountTypeError, setAccountTypeError] = useState<string | undefined>(
    undefined,
  );
  const [targetFloatError, setTargetFloatError] = useState<string | undefined>(
    undefined,
  );
  const [submitError, setSubmitError] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && isSubmitting) return;
    if (!nextOpen) {
      setName("");
      setAccountType(undefined);
      setTargetFloat("");
      setNameError(undefined);
      setAccountTypeError(undefined);
      setTargetFloatError(undefined);
      setSubmitError(undefined);
    }
    onOpenChange(nextOpen);
  }

  function handleAccountTypeChange(nextType: ReconciliationAccountTier) {
    setAccountType(nextType);
    setTargetFloatError(undefined);
  }

  function handleTargetFloatChange(value: string) {
    setTargetFloat(value);
    setTargetFloatError(undefined);
  }

  async function handleSubmit() {
    if (isSubmitting) return;
    setSubmitError(undefined);
    let valid = true;
    let validatedName = "";
    let validatedType: ReconciliationAccountTier | undefined;

    if (name.trim() === "") {
      setNameError(CREATE_ACCOUNT_DIALOG_COPY.nameRequiredError);
      valid = false;
    } else {
      setNameError(undefined);
      validatedName = name.trim();
    }

    if (accountType === undefined) {
      setAccountTypeError(CREATE_ACCOUNT_DIALOG_COPY.typeRequiredError);
      valid = false;
    } else {
      setAccountTypeError(undefined);
      validatedType = accountType;
    }

    const parsedTargetFloat: ParsedTargetFloat =
      accountType === undefined
        ? {}
        : parseTargetFloat(targetFloat, accountType);
    setTargetFloatError(parsedTargetFloat.error);
    if (parsedTargetFloat.error !== undefined) valid = false;

    if (!valid || validatedType === undefined) return;

    setIsSubmitting(true);
    try {
      await onSubmit({
        name: validatedName,
        type: validatedType,
        targetFloat: parsedTargetFloat.value,
      });
      handleOpenChange(false);
    } catch {
      setSubmitError(CREATE_ACCOUNT_DIALOG_COPY.submitError);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <CreateAccountDialogView
      open={open}
      onOpenChange={handleOpenChange}
      name={name}
      onNameChange={setName}
      accountType={accountType}
      onAccountTypeChange={handleAccountTypeChange}
      targetFloat={targetFloat}
      onTargetFloatChange={handleTargetFloatChange}
      nameError={nameError}
      accountTypeError={accountTypeError}
      targetFloatError={targetFloatError}
      submitError={submitError}
      onSubmit={() => void handleSubmit()}
      isSubmitting={isSubmitting}
    />
  );
}
