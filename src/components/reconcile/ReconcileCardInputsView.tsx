"use client";

import { useId } from "react";

import { RECONCILE_CARD_INPUTS_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileCardInputsView.copy";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { CreditCard } from "@/lib/firebase/schema/credit-cards";
import type { CardBalances } from "@/lib/firebase/schema/reconciliations";

const FIELDS = [
  {
    ariaLabel: COPY.statementBalanceAriaLabel,
    key: "statementBalance",
    label: COPY.statementBalanceLabel,
  },
  {
    ariaLabel: COPY.totalBalanceAriaLabel,
    key: "totalBalance",
    label: COPY.totalBalanceLabel,
  },
] as const;

export interface ReconcileCardInputsViewProps {
  cardBalances: Record<string, CardBalances | undefined>;
  cards: CreditCard[];
  onCardBalancesChange: (cardId: string, balances: CardBalances) => void;
}

export function ReconcileCardInputsView({
  cardBalances,
  cards,
  onCardBalancesChange,
}: ReconcileCardInputsViewProps) {
  const instanceId = useId();

  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold">{COPY.heading}</h3>
      <p className="text-xs text-muted-foreground">{COPY.hint}</p>
      <ul className="space-y-4">
        {cards.map((card) => (
          <li key={card.id} className="space-y-2">
            <p className="text-sm font-medium break-words">{card.name}</p>
            {FIELDS.map((field) => (
              <div key={field.key} className="flex items-center gap-3">
                <Label
                  htmlFor={`${instanceId}-${card.id}-${field.key}`}
                  className="min-w-0 flex-1 text-sm font-normal"
                >
                  {field.label}
                </Label>
                <Input
                  id={`${instanceId}-${card.id}-${field.key}`}
                  type="number"
                  step="0.01"
                  aria-label={field.ariaLabel(card.name)}
                  className="w-36 text-right"
                  value={cardBalances[card.id]?.[field.key] ?? ""}
                  onChange={(e) => {
                    const raw = e.target.value;
                    onCardBalancesChange(card.id, {
                      ...cardBalances[card.id],
                      [field.key]: raw === "" ? undefined : Number(raw),
                    });
                  }}
                />
              </div>
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
}
