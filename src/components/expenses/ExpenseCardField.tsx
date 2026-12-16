"use client";

import { useId } from "react";

import { EXPENSE_CARD_FIELD_COPY as COPY } from "@/components/expenses/ExpenseCardField.copy";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import type { CreditCard } from "@/lib/firebase/schema/credit-cards";
import type { ReconciliationExpense } from "@/lib/firebase/schema/reconciliation-expenses";

export interface ExpenseCardFieldProps {
  cardId: string | undefined;
  /** Undefined until the cards load, when a note replaces the choice. */
  cards: CreditCard[] | undefined;
  /** The expense being edited, to warn when saving changes how it counts. */
  expense?: ReconciliationExpense;
  onCardIdChange: (cardId: string | undefined) => void;
}

/** Marks an expense as charged to a card. Hidden when there are no cards. */
export function ExpenseCardField({
  cardId,
  cards,
  expense,
  onCardIdChange,
}: ExpenseCardFieldProps) {
  const selectId = useId();
  const replacedTypeNote =
    expense !== undefined && expense.cardId === undefined
      ? COPY.replacedTypeNotes[expense.type]
      : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      {cards === undefined && (
        <p role="status" className="text-sm text-muted-foreground">
          {COPY.cardsNotLoaded}
        </p>
      )}
      {cards !== undefined && cards.length > 0 && (
        <>
          <Label htmlFor={selectId}>{COPY.label}</Label>
          <Select
            id={selectId}
            value={cardId ?? ""}
            aria-describedby={`${selectId}-hint`}
            onChange={(e) => {
              onCardIdChange(
                e.target.value === "" ? undefined : e.target.value,
              );
            }}
          >
            <option value="">{COPY.noCard}</option>
            {cards.map((card) => (
              <option key={card.id} value={card.id}>
                {card.name}
              </option>
            ))}
          </Select>
          <p id={`${selectId}-hint`} className="text-xs text-muted-foreground">
            {COPY.hint}
          </p>
        </>
      )}
      {replacedTypeNote !== undefined && (
        <p className="text-sm">{replacedTypeNote}</p>
      )}
      {replacedTypeNote !== undefined && cards?.length === 0 && (
        <p className="text-sm">{COPY.addCardFirst}</p>
      )}
    </div>
  );
}
