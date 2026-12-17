"use client";

import { useId } from "react";

import { CurrencyInput } from "@/components/currency-input";
import { ReconcileFieldSaveView } from "@/components/reconcile/ReconcileFieldSaveView";
import { RECONCILE_INVESTMENT_INPUTS_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileInvestmentInputsView.copy";
import { Label } from "@/components/ui/label";
import type { InvestmentAccount } from "@/lib/firebase/schema/investments";
import type { FieldSave } from "@/lib/reconciliation/input-draft-status";
import {
  ALREADY_INVESTED_KEY,
  amountKey,
  type InputFieldKey,
} from "@/lib/reconciliation/input-fields";

export interface ReconcileInvestmentInputsViewProps {
  alreadyInvested: number | undefined;
  /** How each field's latest edit is saving, by field key. */
  fieldSaves?: Record<InputFieldKey, FieldSave>;
  /** Resends the month's failed edits, from a field's failed mark. */
  onRetrySave?: () => void;
  holdingBalances: Record<string, number | undefined>;
  holdings: InvestmentAccount[];
  onAlreadyInvestedChange: (amount: number | undefined) => void;
  onHoldingBalanceChange: (
    holdingId: string,
    balance: number | undefined,
  ) => void;
}

export function ReconcileInvestmentInputsView({
  alreadyInvested,
  fieldSaves = {},
  onRetrySave,
  holdingBalances,
  holdings,
  onAlreadyInvestedChange,
  onHoldingBalanceChange,
}: ReconcileInvestmentInputsViewProps) {
  const instanceId = useId();
  const alreadyInvestedId = `${instanceId}-already-invested`;

  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold">{COPY.heading}</h3>
      {holdings.length === 0 ? (
        <p className="text-sm text-muted-foreground">{COPY.emptyState}</p>
      ) : (
        <ul className="space-y-3">
          {holdings.map((holding) => (
            <li key={holding.id} className="flex items-center gap-3">
              <Label
                htmlFor={`${instanceId}-holding-${holding.id}`}
                className="min-w-0 flex-1 truncate text-sm"
              >
                {holding.name}
              </Label>
              <CurrencyInput
                id={`${instanceId}-holding-${holding.id}`}
                aria-label={COPY.holdingBalanceAriaLabel(holding.name)}
                aria-describedby={`${instanceId}-holding-${holding.id}-save`}
                className="w-36 text-right"
                amount={holdingBalances[holding.id]}
                onAmountChange={(amount) => {
                  onHoldingBalanceChange(holding.id, amount);
                }}
              />
              <ReconcileFieldSaveView
                id={`${instanceId}-holding-${holding.id}-save`}
                label={holding.name}
                onRetry={onRetrySave}
                save={fieldSaves[amountKey("holdingBalances", holding.id)]}
              />
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center gap-3">
        <Label htmlFor={alreadyInvestedId} className="min-w-0 flex-1 text-sm">
          {COPY.alreadyInvestedLabel}
        </Label>
        <CurrencyInput
          id={alreadyInvestedId}
          aria-describedby={`${alreadyInvestedId}-save`}
          className="w-36 text-right"
          nonNegative
          amount={alreadyInvested}
          onAmountChange={onAlreadyInvestedChange}
        />
        <ReconcileFieldSaveView
          id={`${alreadyInvestedId}-save`}
          label={COPY.alreadyInvestedLabel}
          onRetry={onRetrySave}
          save={fieldSaves[ALREADY_INVESTED_KEY]}
        />
      </div>
    </section>
  );
}
