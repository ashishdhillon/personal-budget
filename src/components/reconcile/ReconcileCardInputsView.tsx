"use client";

import { useId } from "react";

import { CurrencyInput } from "@/components/currency-input";
import { InfoTooltip } from "@/components/info-tooltip";
import { RECONCILE_CARD_INPUTS_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileCardInputsView.copy";
import { ReconcileFieldSaveView } from "@/components/reconcile/ReconcileFieldSaveView";
import { ReconcilePastMonthHintView } from "@/components/reconcile/ReconcilePastMonthHintView";
import { Label } from "@/components/ui/label";
import type { CreditCard } from "@/lib/firebase/schema/credit-cards";
import type { CardBalances } from "@/lib/firebase/schema/reconciliations";
import {
  cardTotalBalance,
  isCardTotalAssumed,
} from "@/lib/reconciliation/card-expenses";
import type { FieldSave } from "@/lib/reconciliation/input-draft-status";
import {
  cardBalanceKey,
  type InputFieldKey,
} from "@/lib/reconciliation/input-fields";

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
  /** How each field's latest edit is saving, by field key. */
  fieldSaves?: Record<InputFieldKey, FieldSave>;
  /** Resends the month's failed edits, from a field's failed mark. */
  onRetrySave?: () => void;
  onCardBalancesChange: (cardId: string, balances: CardBalances) => void;
  /** Last month's statement balances, by card id, shown as hints. */
  pastStatementBalances?: Record<string, number>;
}

export function ReconcileCardInputsView({
  cardBalances,
  cards,
  fieldSaves = {},
  onRetrySave,
  onCardBalancesChange,
  pastStatementBalances = {},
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
                <div className="min-w-0 flex-1">
                  <Label
                    htmlFor={`${instanceId}-${card.id}-${field.key}`}
                    className="text-sm font-normal"
                  >
                    {field.label}
                  </Label>
                  {field.key === "statementBalance" && (
                    <ReconcilePastMonthHintView
                      amount={pastStatementBalances[card.id]}
                      id={`${instanceId}-${card.id}-${field.key}-past`}
                    />
                  )}
                </div>
                {field.key === "totalBalance" &&
                  isCardTotalAssumed(cardBalances[card.id]) && (
                    <InfoTooltip
                      className="text-xs text-muted-foreground"
                      label={COPY.assumedTotalHint}
                    >
                      {COPY.assumedTotalMarker}
                    </InfoTooltip>
                  )}
                <CurrencyInput
                  id={`${instanceId}-${card.id}-${field.key}`}
                  step="0.01"
                  aria-label={field.ariaLabel(card.name)}
                  aria-describedby={
                    field.key === "statementBalance" &&
                    pastStatementBalances[card.id] !== undefined
                      ? `${instanceId}-${card.id}-${field.key}-past ${instanceId}-${card.id}-${field.key}-save`
                      : `${instanceId}-${card.id}-${field.key}-save`
                  }
                  className="w-36 text-right"
                  placeholderAmount={
                    field.key === "totalBalance"
                      ? cardTotalBalance(cardBalances[card.id])
                      : undefined
                  }
                  value={cardBalances[card.id]?.[field.key] ?? ""}
                  onChange={(e) => {
                    const raw = e.target.value;
                    onCardBalancesChange(card.id, {
                      ...cardBalances[card.id],
                      [field.key]: raw === "" ? undefined : Number(raw),
                    });
                  }}
                />
                <ReconcileFieldSaveView
                  id={`${instanceId}-${card.id}-${field.key}-save`}
                  label={field.ariaLabel(card.name)}
                  onRetry={onRetrySave}
                  save={fieldSaves[cardBalanceKey(card.id, field.key)]}
                />
              </div>
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
}
