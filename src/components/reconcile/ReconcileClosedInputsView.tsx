"use client";

import { InfoTooltip } from "@/components/info-tooltip";
import { RECONCILE_CLOSED_INPUTS_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileClosedInputsView.copy";
import type {
  ClosedMonth,
  ClosedMonthCardRow,
} from "@/lib/firebase/schema/closed-months";
import { currencyFormatter } from "@/lib/formatters";
import {
  cardTotalBalance,
  isCardTotalAssumed,
} from "@/lib/reconciliation/card-expenses";

export interface ReconcileClosedInputsViewProps {
  closed: ClosedMonth;
}

function amountText(amount: number | undefined): string {
  return amount === undefined
    ? COPY.notEntered
    : currencyFormatter.format(amount);
}

/**
 * The month counted the card's blank total as its statement balance. A month
 * that listed the card as missing counted nothing for it, as did any month
 * closed before a blank total counted.
 */
function isAssumedAtClose(card: ClosedMonthCardRow, closed: ClosedMonth) {
  return (
    isCardTotalAssumed(card) && !closed.outcome.missingCardIds.includes(card.id)
  );
}

const ROW = "flex items-center gap-3 text-sm";
const NAME = "min-w-0 flex-1 break-words";
const AMOUNT = "tabular-nums";
const HEADING = "mb-3 text-sm font-semibold";

/**
 * A closed month's inputs, as text: each row with the name and value it had
 * when the month closed. A bill never entered shows the expected amount the
 * month counted, marked "est.", as does a card total left blank, which counted
 * as the statement balance.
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
                {isAssumedAtClose(card, closed) && (
                  <InfoTooltip
                    className="text-xs text-muted-foreground"
                    label={COPY.assumedTotalHint}
                  >
                    {COPY.estimatedMarker}
                  </InfoTooltip>
                )}
                <span className={AMOUNT}>
                  {COPY.totalBalanceLabel}{" "}
                  {amountText(
                    isAssumedAtClose(card, closed)
                      ? cardTotalBalance(card)
                      : card.totalBalance,
                  )}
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
