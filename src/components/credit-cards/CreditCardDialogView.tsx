"use client";

import { useId } from "react";

import { CREDIT_CARD_DIALOG_COPY as COPY } from "@/components/credit-cards/CreditCardDialog.copy";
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

export interface CreditCardDialogViewProps {
  isEditing?: boolean;
  isSubmitting?: boolean;
  name: string;
  nameError: string | undefined;
  onNameChange: (name: string) => void;
  onOpenChange: (open: boolean) => void;
  onSubmit: () => void;
  open: boolean;
  submitError: string | undefined;
}

export function CreditCardDialogView({
  isEditing = false,
  isSubmitting = false,
  name,
  nameError,
  onNameChange,
  onOpenChange,
  onSubmit,
  open,
  submitError,
}: CreditCardDialogViewProps) {
  const nameId = useId();

  return (
    <DialogRoot open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogBackdrop />
        <DialogPopup>
          <DialogTitle>
            {isEditing ? COPY.editTitle : COPY.addTitle}
          </DialogTitle>
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              onSubmit();
            }}
          >
            <div className="mt-4 flex flex-col gap-1.5">
              <Label htmlFor={nameId}>{COPY.nameLabel}</Label>
              <Input
                id={nameId}
                type="text"
                value={name}
                onChange={(e) => {
                  onNameChange(e.target.value);
                }}
                placeholder={COPY.namePlaceholder}
                aria-invalid={nameError !== undefined}
                aria-describedby={
                  nameError !== undefined ? `${nameId}-error` : undefined
                }
              />
              {nameError !== undefined && (
                <p
                  id={`${nameId}-error`}
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {nameError}
                </p>
              )}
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
                onClick={() => {
                  onOpenChange(false);
                }}
              >
                {COPY.cancelButton}
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? COPY.submittingButton : COPY.submitButton}
              </Button>
            </div>
          </form>
        </DialogPopup>
      </DialogPortal>
    </DialogRoot>
  );
}
