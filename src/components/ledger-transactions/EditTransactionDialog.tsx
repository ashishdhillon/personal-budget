"use client";

import { useState } from "react";

import { EDIT_TRANSACTION_DIALOG_COPY } from "@/components/ledger-transactions/EditTransactionDialog.copy";
import { EditTransactionDialogView } from "@/components/ledger-transactions/EditTransactionDialogView";
import { type CalendarDay, isCalendarDay } from "@/lib/calendar-day";
import type { BudgetLedgerTransaction } from "@/lib/firebase/schema/budget-ledger-transactions";

export type EditTransactionInput = Pick<
  BudgetLedgerTransaction,
  "date" | "amount" | "description"
> & {
  /** The expense's notes; blank removes them. */
  notes: string;
};

export interface EditTransactionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: EditTransactionInput) => Promise<void>;
  isSubmitting: boolean;
  /** The transaction's calendar day, as `YYYY-MM-DD`. */
  initialDate: CalendarDay;
  initialAmount: number;
  initialDescription: string;
  initialNotes?: string;
}

export function EditTransactionDialog({
  open,
  onOpenChange,
  onSubmit,
  isSubmitting,
  initialDate,
  initialAmount,
  initialDescription,
  initialNotes = "",
}: EditTransactionDialogProps) {
  const [date, setDate] = useState(initialDate);
  const [amount, setAmount] = useState(() => String(initialAmount));
  const [description, setDescription] = useState(initialDescription);
  const [notes, setNotes] = useState(initialNotes);
  const [dateError, setDateError] = useState<string | undefined>(undefined);
  const [amountError, setAmountError] = useState<string | undefined>(undefined);
  const [descriptionError, setDescriptionError] = useState<string | undefined>(
    undefined,
  );
  const [submitError, setSubmitError] = useState<string | undefined>(undefined);

  const resetForm = () => {
    setDate(initialDate);
    setAmount(String(initialAmount));
    setDescription(initialDescription);
    setNotes(initialNotes);
    setDateError(undefined);
    setAmountError(undefined);
    setDescriptionError(undefined);
    setSubmitError(undefined);
  };

  // Reset local state when the dialog is reused for a different transaction
  // (initial* props change while the component stays mounted). Adjusting
  // state during render avoids an extra effect-driven render pass.
  const initialKey = `${initialDate}|${String(initialAmount)}|${initialDescription}|${initialNotes}`;
  const [syncedInitialKey, setSyncedInitialKey] = useState(initialKey);
  if (initialKey !== syncedInitialKey) {
    setSyncedInitialKey(initialKey);
    resetForm();
  }

  const handleClose = () => {
    resetForm();
    onOpenChange(false);
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setSubmitError(undefined);

    let valid = true;

    if (date.trim().length === 0) {
      setDateError(EDIT_TRANSACTION_DIALOG_COPY.dateRequiredError);
      valid = false;
    } else if (!isCalendarDay(date)) {
      setDateError(EDIT_TRANSACTION_DIALOG_COPY.dateInvalidError);
      valid = false;
    }

    const parsedAmount = parseFloat(amount);
    if (amount.trim().length === 0) {
      setAmountError(EDIT_TRANSACTION_DIALOG_COPY.amountRequiredError);
      valid = false;
    } else if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setAmountError(EDIT_TRANSACTION_DIALOG_COPY.amountInvalidError);
      valid = false;
    }

    if (description.trim().length === 0) {
      setDescriptionError(
        EDIT_TRANSACTION_DIALOG_COPY.descriptionRequiredError,
      );
      valid = false;
    }

    if (!valid) {
      return;
    }

    try {
      await onSubmit({
        date,
        amount: parsedAmount,
        description: description.trim(),
        notes: notes.trim(),
      });
      handleClose();
    } catch {
      setSubmitError(EDIT_TRANSACTION_DIALOG_COPY.submitError);
    }
  };

  return (
    <EditTransactionDialogView
      open={open}
      onClose={handleClose}
      isSubmitting={isSubmitting}
      date={date}
      onDateChange={(value) => {
        setDate(value);
        setDateError(undefined);
      }}
      amount={amount}
      onAmountChange={(value) => {
        setAmount(value);
        setAmountError(undefined);
      }}
      description={description}
      onDescriptionChange={(value) => {
        setDescription(value);
        setDescriptionError(undefined);
      }}
      dateError={dateError}
      amountError={amountError}
      notes={notes}
      onNotesChange={setNotes}
      descriptionError={descriptionError}
      submitError={submitError}
      onSubmit={() => void handleSubmit()}
    />
  );
}
