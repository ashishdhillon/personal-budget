"use client";

import { useState } from "react";

import { EDIT_EXPENSE_DIALOG_COPY } from "@/components/reconcile/EditExpenseDialog.copy";
import { EditExpenseDialogView } from "@/components/reconcile/EditExpenseDialogView";
import { availableCardId } from "@/lib/credit-cards/available-cards";
import type { CreditCard } from "@/lib/firebase/schema/credit-cards";
import {
  expenseTypeFor,
  type ReconciliationExpense,
  type ReconciliationExpenseType,
} from "@/lib/firebase/schema/reconciliation-expenses";

export interface EditExpenseInput {
  /** Present even when undefined, which clears the expense's card. */
  cardId: string | undefined;
  isFixed: boolean;
  name: string;
  type: ReconciliationExpenseType;
  typicalAmount: number;
}

export interface EditExpenseDialogProps {
  /** Undefined until the cards load. */
  cards: CreditCard[] | undefined;
  expense: ReconciliationExpense | undefined;
  onOpenChange: (open: boolean) => void;
  onSubmit: (id: string, data: EditExpenseInput) => Promise<unknown>;
  open: boolean;
}

export function EditExpenseDialog({
  cards,
  expense,
  onOpenChange,
  onSubmit,
  open,
}: EditExpenseDialogProps) {
  const [name, setName] = useState(expense?.name ?? "");
  const [chosenCardId, setChosenCardId] = useState(expense?.cardId);
  const [isFixed, setIsFixed] = useState(expense?.isFixed ?? false);
  const [typicalAmount, setTypicalAmount] = useState(
    expense?.typicalAmount !== undefined ? String(expense.typicalAmount) : "",
  );
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [typicalAmountError, setTypicalAmountError] = useState<
    string | undefined
  >(undefined);
  const [submitError, setSubmitError] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // The card can be deleted elsewhere while the dialog is open.
  const cardId = availableCardId(chosenCardId, cards);

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && isSubmitting) return;
    if (!nextOpen) {
      setNameError(undefined);
      setTypicalAmountError(undefined);
      setSubmitError(undefined);
    }
    onOpenChange(nextOpen);
  }

  async function handleSubmit() {
    if (isSubmitting || expense === undefined) return;
    setSubmitError(undefined);
    let valid = true;
    let validatedName = "";

    if (name.trim() === "") {
      setNameError(EDIT_EXPENSE_DIALOG_COPY.nameRequiredError);
      valid = false;
    } else {
      setNameError(undefined);
      validatedName = name.trim();
    }

    const parsed = parseFloat(typicalAmount);
    if (isNaN(parsed) || parsed <= 0) {
      setTypicalAmountError(EDIT_EXPENSE_DIALOG_COPY.amountInvalidError);
      valid = false;
    } else {
      setTypicalAmountError(undefined);
    }

    if (!valid) return;

    setIsSubmitting(true);
    try {
      await onSubmit(expense.id, {
        cardId,
        isFixed,
        name: validatedName,
        type: expenseTypeFor(cardId),
        typicalAmount: parsed,
      });
      handleOpenChange(false);
    } catch {
      setSubmitError(EDIT_EXPENSE_DIALOG_COPY.submitError);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <EditExpenseDialogView
      open={open}
      onOpenChange={handleOpenChange}
      name={name}
      onNameChange={setName}
      cardId={cardId}
      cards={cards}
      expense={expense}
      onCardIdChange={setChosenCardId}
      isFixed={isFixed}
      onIsFixedChange={setIsFixed}
      typicalAmount={typicalAmount}
      onTypicalAmountChange={setTypicalAmount}
      nameError={nameError}
      typicalAmountError={typicalAmountError}
      submitError={submitError}
      onSubmit={() => void handleSubmit()}
      isSubmitting={isSubmitting}
    />
  );
}
