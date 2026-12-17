"use client";

import { InfoTooltip } from "@/components/info-tooltip";
import { RECONCILE_CLOSED_INPUTS_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileClosedInputsView.copy";
import type { ClosedMonth } from "@/lib/firebase/schema/closed-months";
import { currencyFormatter } from "@/lib/formatters";

export interface ReconcileClosedInputsViewProps {
  closed: ClosedMonth;
}

function amountText(amount: number | undefined): string {
  return amount === undefined
    ? COPY.notEntered
    : currencyFormatter.format(amount);
}

const ROW = "flex items-center gap-3 text-sm";
const NAME = "min-w-0 flex-1 break-words";
const AMOUNT = "tabular-nums";
const HEADING = "mb-3 text-sm font-semibold";

/**
 * A closed month's inputs, as text: each row with the name and value it had
 * when the month closed. A bill never entered shows the expected amount the
 * month counted, marked "est.".
 */
export function ReconcileClosedInputsView({
  closed,
}: ReconcileClosedInputsViewProps) {
  return (
    <div className="space-y-6">
      {closed.accounts.length > 0 && (
        <section>
          <h3 className={HEADING}>{COPY.accountsHeading}</h3>
          <ul aria-label={COPY.accountsHeading} className="space-y-2">
            {closed.accounts.map((account) => (
              <li key={account.id} className={ROW}>
                <span className={NAME}>{account.name}</span>
                <span className={AMOUNT}>{amountText(account.balance)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {closed.expenses.length > 0 && (
        <section>
          <h3 className={HEADING}>{COPY.expensesHeading}</h3>
          <ul aria-label={COPY.expensesHeading} className="space-y-2">
            {closed.expenses.map((expense) => (
              <li key={expense.id} className={ROW}>
                <span className={NAME}>{expense.name}</span>
                {expense.estimated && (
                  <InfoTooltip
                    className="text-xs text-muted-foreground"
                    label={COPY.estimatedHint}
                  >
                    {COPY.estimatedMarker}
                  </InfoTooltip>
                )}
                <span className={AMOUNT}>
                  {currencyFormatter.format(expense.amount)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {closed.cards.length > 0 && (
        <section>
          <h3 className={HEADING}>{COPY.cardsHeading}</h3>
          <ul aria-label={COPY.cardsHeading} className="space-y-2">
            {closed.cards.map((card) => (
              <li key={card.id} className={ROW}>
                <span className={NAME}>{card.name}</span>
                <span className={AMOUNT}>
                  {COPY.statementBalanceLabel}{" "}
                  {amountText(card.statementBalance)}
                </span>
                <span className={AMOUNT}>
                  {COPY.totalBalanceLabel} {amountText(card.totalBalance)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h3 className={HEADING}>{COPY.holdingsHeading}</h3>
        <ul aria-label={COPY.holdingsHeading} className="space-y-2">
          {closed.holdings.map((holding) => (
            <li key={holding.id} className={ROW}>
              <span className={NAME}>{holding.name}</span>
              <span className={AMOUNT}>{amountText(holding.balance)}</span>
            </li>
          ))}
          <li className={ROW}>
            <span className={NAME}>{COPY.alreadyInvestedLabel}</span>
            <span className={AMOUNT}>
              {currencyFormatter.format(closed.alreadyInvested)}
            </span>
          </li>
        </ul>
      </section>
    </div>
  );
}
