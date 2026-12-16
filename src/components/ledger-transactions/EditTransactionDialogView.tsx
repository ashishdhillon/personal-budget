"use client";

import { useId } from "react";

import { EDIT_TRANSACTION_DIALOG_COPY } from "@/components/ledger-transactions/EditTransactionDialog.copy";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export interface EditTransactionDialogViewProps {
  open: boolean;
  onClose: () => void;
  isSubmitting: boolean;
  date: string;
  onDateChange: (value: string) => void;
  amount: string;
  onAmountChange: (value: string) => void;
  description: string;
  onDescriptionChange: (value: string) => void;
  notes: string;
  onNotesChange: (value: string) => void;
  dateError: string | undefined;
  amountError: string | undefined;
  descriptionError: string | undefined;
  submitError: string | undefined;
  onSubmit: () => void;
}

export function EditTransactionDialogView({
  open,
  onClose,
  isSubmitting,
  date,
  onDateChange,
  amount,
  onAmountChange,
  description,
  onDescriptionChange,
  notes,
  onNotesChange,
  dateError,
  amountError,
  descriptionError,
  submitError,
  onSubmit,
}: EditTransactionDialogViewProps) {
  const baseId = useId();
  const dateInputId = `${baseId}-date`;
  const dateErrorId = `${baseId}-date-error`;
  const amountInputId = `${baseId}-amount`;
  const amountErrorId = `${baseId}-amount-error`;
  const descriptionInputId = `${baseId}-description`;
  const descriptionErrorId = `${baseId}-description-error`;
  const notesInputId = `${baseId}-notes`;

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen: boolean) => {
        if (!isOpen && isSubmitting) return;
        if (!isOpen) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{EDIT_TRANSACTION_DIALOG_COPY.title}</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
          noValidate
        >
          <div className="flex flex-col gap-4 py-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={dateInputId}>
                {EDIT_TRANSACTION_DIALOG_COPY.dateLabel}
              </Label>
              <Input
                id={dateInputId}
                type="date"
                required
                value={date}
                onChange={(e) => {
                  onDateChange(e.target.value);
                }}
                aria-invalid={dateError !== undefined}
                aria-describedby={dateError ? dateErrorId : undefined}
              />
              {dateError !== undefined && (
                <p
                  id={dateErrorId}
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {dateError}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={amountInputId}>
                {EDIT_TRANSACTION_DIALOG_COPY.amountLabel}
              </Label>
              <Input
                id={amountInputId}
                type="number"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(e) => {
                  onAmountChange(e.target.value);
                }}
                placeholder={EDIT_TRANSACTION_DIALOG_COPY.amountPlaceholder}
                aria-invalid={amountError !== undefined}
                aria-describedby={amountError ? amountErrorId : undefined}
              />
              {amountError !== undefined && (
                <p
                  id={amountErrorId}
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {amountError}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={descriptionInputId}>
                {EDIT_TRANSACTION_DIALOG_COPY.descriptionLabel}
              </Label>
              <Input
                id={descriptionInputId}
                type="text"
                value={description}
                onChange={(e) => {
                  onDescriptionChange(e.target.value);
                }}
                placeholder={
                  EDIT_TRANSACTION_DIALOG_COPY.descriptionPlaceholder
                }
                aria-invalid={descriptionError !== undefined}
                aria-describedby={
                  descriptionError ? descriptionErrorId : undefined
                }
              />
              {descriptionError !== undefined && (
                <p
                  id={descriptionErrorId}
                  role="alert"
                  className="text-xs text-destructive"
                >
                  {descriptionError}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={notesInputId}>
                {EDIT_TRANSACTION_DIALOG_COPY.notesLabel}
              </Label>
              <Textarea
                id={notesInputId}
                rows={3}
                value={notes}
                onChange={(e) => {
                  onNotesChange(e.target.value);
                }}
                placeholder={EDIT_TRANSACTION_DIALOG_COPY.notesPlaceholder}
              />
            </div>
            {submitError !== undefined && (
              <p role="alert" className="text-xs text-destructive">
                {submitError}
              </p>
            )}
          </div>
          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
            >
              {EDIT_TRANSACTION_DIALOG_COPY.cancelButton}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? EDIT_TRANSACTION_DIALOG_COPY.submittingButton
                : EDIT_TRANSACTION_DIALOG_COPY.submitButton}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
