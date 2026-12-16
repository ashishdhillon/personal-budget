"use client";

import { useId } from "react";

import { CREDIT_CARD_LIST_COPY as COPY } from "@/components/credit-cards/CreditCardList.copy";
import { Button } from "@/components/ui/button";
import type { CreditCard } from "@/lib/firebase/schema/credit-cards";

export interface CreditCardListProps {
  cards: CreditCard[];
  /** The cards failed to load. */
  hasError?: boolean;
  /** The cards are still loading. */
  isLoading?: boolean;
  onAddCard: () => void;
  onDeleteCard: (card: CreditCard) => void;
  onEditCard: (card: CreditCard) => void;
  /** Explain replacing an expense that stands in for a card's bill. */
  showReplaceHint?: boolean;
}

export function CreditCardList({
  cards,
  hasError = false,
  isLoading = false,
  onAddCard,
  onDeleteCard,
  onEditCard,
  showReplaceHint = false,
}: CreditCardListProps) {
  const headingId = useId();
  const isReady = !isLoading && !hasError;

  return (
    <section
      aria-labelledby={headingId}
      className="mx-auto flex w-full max-w-2xl flex-col gap-3 px-4 pb-8"
    >
      <h2
        id={headingId}
        className="text-xs font-semibold tracking-widest text-muted-foreground"
      >
        {COPY.heading}
      </h2>

      {hasError && (
        <p role="alert" className="text-sm text-destructive">
          {COPY.loadError}
        </p>
      )}

      {isLoading && !hasError && (
        <p className="text-sm text-muted-foreground">{COPY.loading}</p>
      )}

      {isReady && cards.length === 0 && (
        <p className="text-sm text-muted-foreground">{COPY.emptyState}</p>
      )}

      {isReady && cards.length > 0 && (
        <>
          <ul
            aria-labelledby={headingId}
            className="divide-y rounded-lg border"
          >
            {cards.map((card) => (
              <li
                key={card.id}
                className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
              >
                <span className="min-w-0 font-medium break-words">
                  {card.name}
                </span>
                <div className="flex shrink-0 gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={COPY.editAriaLabel(card.name)}
                    onClick={() => {
                      onEditCard(card);
                    }}
                  >
                    {COPY.editButton}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={COPY.deleteAriaLabel(card.name)}
                    onClick={() => {
                      onDeleteCard(card);
                    }}
                  >
                    {COPY.deleteButton}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          {showReplaceHint && (
            <p className="text-xs text-muted-foreground">{COPY.replaceHint}</p>
          )}
        </>
      )}

      {isReady && (
        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={onAddCard}
        >
          {COPY.addButton}
        </Button>
      )}
    </section>
  );
}
