"use client";

import { useState } from "react";

import { CreditCardDialog } from "@/components/credit-cards/CreditCardDialog";
import { CreditCardList } from "@/components/credit-cards/CreditCardList";
import { DeleteCreditCardDialog } from "@/components/credit-cards/DeleteCreditCardDialog";
import { DELETE_CREDIT_CARD_DIALOG_COPY } from "@/components/credit-cards/DeleteCreditCardDialog.copy";
import {
  useCreditCards,
  useDeleteCreditCard,
  useSaveCreditCard,
} from "@/hooks/use-credit-cards";
import { useReconciliationExpenses } from "@/hooks/use-reconciliation-expenses";
import type { CreditCard } from "@/lib/firebase/schema/credit-cards";

export interface CreditCardSectionProps {
  uid: string;
}

/** The user's credit cards with their add, edit and delete dialogs. */
export function CreditCardSection({ uid }: CreditCardSectionProps) {
  const cardsQuery = useCreditCards(uid);
  const expensesQuery = useReconciliationExpenses(uid);
  const saveCard = useSaveCreditCard(uid);
  const deleteCard = useDeleteCreditCard(uid);
  const [isAdding, setIsAdding] = useState(false);
  const [editing, setEditing] = useState<CreditCard>();
  const [deleting, setDeleting] = useState<CreditCard>();

  const expensesKnown =
    !expensesQuery.isLoading && expensesQuery.error === undefined;
  const chargedExpenseNames = expensesKnown
    ? expensesQuery.reconciliationExpenses
        .filter((e) => deleting !== undefined && e.cardId === deleting.id)
        .map((e) => e.name)
    : undefined;

  return (
    <>
      <CreditCardList
        cards={cardsQuery.creditCards}
        hasError={cardsQuery.error !== undefined}
        isLoading={cardsQuery.isLoading}
        onAddCard={() => {
          setIsAdding(true);
        }}
        onDeleteCard={setDeleting}
        onEditCard={setEditing}
        showReplaceHint={expensesQuery.reconciliationExpenses.some(
          ({ cardId }) => cardId === undefined,
        )}
      />
      <CreditCardDialog
        open={isAdding}
        onOpenChange={setIsAdding}
        onSubmit={(input) => saveCard.mutateAsync({ input })}
      />
      <CreditCardDialog
        key={editing?.id ?? "none"}
        card={editing}
        open={editing !== undefined}
        onOpenChange={(open) => {
          if (!open) setEditing(undefined);
        }}
        onSubmit={(input) => saveCard.mutateAsync({ id: editing?.id, input })}
      />
      <DeleteCreditCardDialog
        cardName={deleting?.name ?? ""}
        chargedExpenseNames={chargedExpenseNames}
        deleteError={
          deleteCard.isError
            ? DELETE_CREDIT_CARD_DIALOG_COPY.deleteError
            : undefined
        }
        isDeleting={deleteCard.isPending}
        onConfirm={() => {
          if (deleting === undefined) return;
          deleteCard.mutate(deleting.id, {
            onSuccess: () => {
              setDeleting(undefined);
            },
          });
        }}
        onOpenChange={(open) => {
          if (!open && !deleteCard.isPending) {
            setDeleting(undefined);
            deleteCard.reset();
          }
        }}
        open={deleting !== undefined}
      />
    </>
  );
}
