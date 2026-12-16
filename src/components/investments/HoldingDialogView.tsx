"use client";

import { HOLDING_DIALOG_COPY } from "@/components/investments/HoldingDialog.copy";
import { Button } from "@/components/ui/button";
import {
  DialogBackdrop,
  DialogPopup,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface HoldingDialogViewProps {
  isSubmitting?: boolean;
  name: string;
  nameError?: string;
  onClose: () => void;
  onNameChange: (value: string) => void;
  onSubmit: () => void;
  onTargetPercentChange: (value: string) => void;
  submitError?: string;
  targetPercent: string;
  targetPercentError?: string;
  title: string;
}

export function HoldingDialogView({
  isSubmitting = false,
  name,
  nameError,
  onClose,
  onNameChange,
  onSubmit,
  onTargetPercentChange,
  submitError,
  targetPercent,
  targetPercentError,
  title,
}: HoldingDialogViewProps) {
  return (
    <DialogRoot
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogPortal>
        <DialogBackdrop />
        <DialogPopup>
          <DialogTitle>{title}</DialogTitle>
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              onSubmit();
            }}
          >
            <div className="mt-4 flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="holding-name">
                  {HOLDING_DIALOG_COPY.nameLabel}
                </Label>
                <Input
                  id="holding-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    onNameChange(e.target.value);
                  }}
                  placeholder={HOLDING_DIALOG_COPY.namePlaceholder}
                  aria-invalid={nameError !== undefined}
                  aria-describedby={
                    nameError !== undefined ? "holding-name-error" : undefined
                  }
                />
                {nameError !== undefined && (
                  <p
                    id="holding-name-error"
                    role="alert"
                    className="text-sm text-destructive"
                  >
                    {nameError}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="holding-target-percent">
                  {HOLDING_DIALOG_COPY.targetPercentLabel}
                </Label>
                <Input
                  id="holding-target-percent"
                  type="number"
                  min="0"
                  max="100"
                  step="any"
                  value={targetPercent}
                  onChange={(e) => {
                    onTargetPercentChange(e.target.value);
                  }}
                  placeholder={HOLDING_DIALOG_COPY.targetPercentPlaceholder}
                  aria-invalid={targetPercentError !== undefined}
                  aria-describedby={
                    targetPercentError !== undefined
                      ? "holding-target-percent-error"
                      : undefined
                  }
                />
                {targetPercentError !== undefined && (
                  <p
                    id="holding-target-percent-error"
                    role="alert"
                    className="text-sm text-destructive"
                  >
                    {targetPercentError}
                  </p>
                )}
              </div>
            </div>

            {submitError !== undefined && (
              <p role="alert" className="mt-2 text-sm text-destructive">
                {submitError}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={onClose}
              >
                {HOLDING_DIALOG_COPY.cancelButton}
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting
                  ? HOLDING_DIALOG_COPY.savingButton
                  : HOLDING_DIALOG_COPY.saveButton}
              </Button>
            </div>
          </form>
        </DialogPopup>
      </DialogPortal>
    </DialogRoot>
  );
}
