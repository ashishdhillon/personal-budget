"use client";

import { useState } from "react";

import { HOLDING_DIALOG_COPY } from "@/components/investments/HoldingDialog.copy";
import { HoldingDialogView } from "@/components/investments/HoldingDialogView";
import type { InvestmentAccount } from "@/lib/firebase/schema/investments";

export type HoldingInput = Pick<InvestmentAccount, "name" | "targetPercent">;

export interface HoldingDialogProps {
  /** The holding to edit; omitted when adding one. */
  holding?: InvestmentAccount;
  onClose: () => void;
  onSubmit: (data: HoldingInput) => Promise<unknown>;
}

function targetPercentErrorFor(value: string): string | undefined {
  if (value.trim() === "") {
    return HOLDING_DIALOG_COPY.targetPercentRequiredError;
  }
  const parsed = Number(value);
  return parsed >= 0 && parsed <= 100
    ? undefined
    : HOLDING_DIALOG_COPY.targetPercentInvalidError;
}

/**
 * Adds or edits a holding. Mount it to open it, so each opening starts from
 * the holding's current values. Targets that don't total 100% are allowed:
 * holdings are entered one at a time, and the page says what they total.
 */
export function HoldingDialog({
  holding,
  onClose,
  onSubmit,
}: HoldingDialogProps) {
  const [name, setName] = useState(holding?.name ?? "");
  const [targetPercent, setTargetPercent] = useState(
    holding === undefined ? "" : String(holding.targetPercent),
  );
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [targetPercentError, setTargetPercentError] = useState<
    string | undefined
  >(undefined);
  const [submitError, setSubmitError] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit() {
    if (isSubmitting) return;
    const trimmedName = name.trim();
    const nextNameError =
      trimmedName === "" ? HOLDING_DIALOG_COPY.nameRequiredError : undefined;
    const nextTargetPercentError = targetPercentErrorFor(targetPercent);
    setNameError(nextNameError);
    setTargetPercentError(nextTargetPercentError);
    setSubmitError(undefined);
    if (nextNameError !== undefined || nextTargetPercentError !== undefined) {
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        name: trimmedName,
        targetPercent: Number(targetPercent),
      });
      onClose();
    } catch {
      setSubmitError(HOLDING_DIALOG_COPY.submitError);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <HoldingDialogView
      isSubmitting={isSubmitting}
      name={name}
      nameError={nameError}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      onNameChange={setName}
      onSubmit={() => void handleSubmit()}
      onTargetPercentChange={setTargetPercent}
      submitError={submitError}
      targetPercent={targetPercent}
      targetPercentError={targetPercentError}
      title={
        holding === undefined
          ? HOLDING_DIALOG_COPY.addTitle
          : HOLDING_DIALOG_COPY.editTitle
      }
    />
  );
}
