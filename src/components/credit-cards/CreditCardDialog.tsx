"use client";

import { useState } from "react";

import { CREDIT_CARD_DIALOG_COPY as COPY } from "@/components/credit-cards/CreditCardDialog.copy";
import { CreditCardDialogView } from "@/components/credit-cards/CreditCardDialogView";
import type { CreditCardInput } from "@/lib/credit-cards/schema";
import type { CreditCard } from "@/lib/firebase/schema/credit-cards";

export interface CreditCardDialogProps {
  /** The card to edit; absent to add one. Key the dialog by it. */
  card?: CreditCard;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: CreditCardInput) => Promise<unknown>;
  open: boolean;
}

export function CreditCardDialog({
  card,
  onOpenChange,
  onSubmit,
  open,
}: CreditCardDialogProps) {
  const [name, setName] = useState(card?.name ?? "");
  const [nameError, setNameError] = useState<string>();
  const [submitError, setSubmitError] = useState<string>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && isSubmitting) return;
    if (!nextOpen) {
      setName(card?.name ?? "");
      setNameError(undefined);
      setSubmitError(undefined);
    }
    onOpenChange(nextOpen);
  }

  async function handleSubmit() {
    if (isSubmitting) return;
    setSubmitError(undefined);
    const trimmed = name.trim();
    setNameError(trimmed === "" ? COPY.nameRequiredError : undefined);
    if (trimmed === "") return;

    setIsSubmitting(true);
    try {
      await onSubmit({ name: trimmed });
      setName(card === undefined ? "" : trimmed);
      onOpenChange(false);
    } catch {
      setSubmitError(COPY.submitError);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <CreditCardDialogView
      isEditing={card !== undefined}
      isSubmitting={isSubmitting}
      name={name}
      nameError={nameError}
      onNameChange={setName}
      onOpenChange={handleOpenChange}
      onSubmit={() => void handleSubmit()}
      open={open}
      submitError={submitError}
    />
  );
}
