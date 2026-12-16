"use client";

import { ExpenseCardField } from "@/components/expenses/ExpenseCardField";
import { ExpenseFixedField } from "@/components/expenses/ExpenseFixedField";
import { EDIT_EXPENSE_DIALOG_COPY } from "@/components/reconcile/EditExpenseDialog.copy";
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
import type { CreditCard } from "@/lib/firebase/schema/credit-cards";
import type { ReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";

export interface EditExpenseDialogViewProps {
  cardId: string | undefined;
  /** Undefined until the cards load. */
  cards: CreditCard[] | undefined;
  expense: ReconciliationExpense | undefined;
  isFixed: boolean;
  isSubmitting: boolean;
  name: string;
  nameError: string | undefined;
  onCardIdChange: (cardId: string | undefined) => void;
  onIsFixedChange: (isFixed: boolean) => void;
  onNameChange: (value: string) => void;
  onOpenChange: (open: boolean) => void;
  onSubmit: () => void;
  onTypicalAmountChange: (value: string) => void;
  open: boolean;
  submitError: string | undefined;
  typicalAmount: string;
  typicalAmountError: string | undefined;
}

export function EditExpenseDialogView({
  cardId,
  cards,
  expense,
  isFixed,
  isSubmitting,
  name,
  nameError,
  onCardIdChange,
  onIsFixedChange,
  onNameChange,
  onOpenChange,
  onSubmit,
  onTypicalAmountChange,
  open,
  submitError,
  typicalAmount,
  typicalAmountError,
}: EditExpenseDialogViewProps) {
  return (
    <DialogRoot open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogBackdrop />
        <DialogPopup className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <DialogTitle>{EDIT_EXPENSE_DIALOG_COPY.title}</DialogTitle>
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              onSubmit();
            }}
          >
            <div className="mt-4 flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-expense-name">
                  {EDIT_EXPENSE_DIALOG_COPY.nameLabel}
                </Label>
                <Input
                  id="edit-expense-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    onNameChange(e.target.value);
                  }}
                  placeholder={EDIT_EXPENSE_DIALOG_COPY.namePlaceholder}
                  aria-invalid={nameError !== undefined}
                  aria-describedby={
                    nameError !== undefined
                      ? "edit-expense-name-error"
                      : undefined
                  }
                />
                {nameError !== undefined && (
                  <p
                    id="edit-expense-name-error"
                    role="alert"
                    className="text-sm text-destructive"
                  >
                    {nameError}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-expense-amount">
                  {isFixed
                    ? EDIT_EXPENSE_DIALOG_COPY.amountLabel
                    : EDIT_EXPENSE_DIALOG_COPY.amountLabelVaries}
                </Label>
                <Input
                  id="edit-expense-amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={typicalAmount}
                  onChange={(e) => {
                    onTypicalAmountChange(e.target.value);
                  }}
                  placeholder={EDIT_EXPENSE_DIALOG_COPY.amountPlaceholder}
                  aria-invalid={typicalAmountError !== undefined}
                  aria-describedby={
                    typicalAmountError !== undefined
                      ? "edit-expense-amount-error"
                      : undefined
                  }
                />
                {typicalAmountError !== undefined && (
                  <p
                    id="edit-expense-amount-error"
                    role="alert"
                    className="text-sm text-destructive"
                  >
                    {typicalAmountError}
                  </p>
                )}
              </div>

              <ExpenseFixedField
                isFixed={isFixed}
                isOnCard={cardId !== undefined}
                onIsFixedChange={onIsFixedChange}
              />

              <ExpenseCardField
                cardId={cardId}
                cards={cards}
                expense={expense}
                onCardIdChange={onCardIdChange}
              />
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
                {EDIT_EXPENSE_DIALOG_COPY.cancelButton}
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting
                  ? EDIT_EXPENSE_DIALOG_COPY.savingButton
                  : EDIT_EXPENSE_DIALOG_COPY.submitButton}
              </Button>
            </div>
          </form>
        </DialogPopup>
      </DialogPortal>
    </DialogRoot>
  );
}
