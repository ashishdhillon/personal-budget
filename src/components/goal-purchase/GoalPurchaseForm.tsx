"use client";

import Link from "next/link";
import { useState } from "react";

import { GOAL_PURCHASE_FORM_COPY } from "@/components/goal-purchase/copy";
import { PurchaseAmountField } from "@/components/goal-purchase/PurchaseAmountField";
import { PurchaseDetailsFields } from "@/components/goal-purchase/PurchaseDetailsFields";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  type CalendarDay,
  isCalendarDay,
  todayCalendarDay,
} from "@/lib/calendar-day";
import { currencyFormatter } from "@/lib/formatters";

export interface PurchaseFormData {
  amount: number;
  date: CalendarDay;
  description: string;
  notes: string;
}

export interface GoalPurchaseFormProps {
  /** Whether recording the purchase closes the goal: a single-purchase goal. */
  closesGoal?: boolean;
  /**
   * What is left of the goal's target to spend: the pre-filled amount. The
   * field follows it until the user types an amount of their own.
   */
  defaultAmount: number;
  /**
   * A purchase to fill the form with, such as one cancelled by reopening its
   * goal. Its amount counts as the user's own: it no longer follows
   * `defaultAmount`.
   */
  initial?: PurchaseFormData;
  /** The ledger's cash, to warn when the purchase would take more. */
  ledgerCashBalance: number;
  ledgerName: string;
  onSubmit: (data: PurchaseFormData) => Promise<void> | void;
  /**
   * Leave the amount empty instead of pre-filling what is left. Used after a
   * purchase is recorded, so a second click cannot record it again.
   */
  startBlank?: boolean;
}

export function GoalPurchaseForm({
  closesGoal = false,
  defaultAmount,
  initial,
  ledgerCashBalance,
  ledgerName,
  onSubmit,
  startBlank = false,
}: GoalPurchaseFormProps) {
  // `undefined` until the user types: the field then follows `defaultAmount`,
  // which changes as the goal's target or purchases do. A blank start counts
  // as typed, so it stays blank.
  const [typedAmount, setTypedAmount] = useState(
    initial !== undefined
      ? String(initial.amount)
      : startBlank
        ? ""
        : undefined,
  );
  const amountStr =
    typedAmount ?? (defaultAmount > 0 ? String(defaultAmount) : "");
  const [dateStr, setDateStr] = useState(
    () => initial?.date ?? todayCalendarDay(),
  );
  const [description, setDescription] = useState(initial?.description ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [amountError, setAmountError] = useState<string | undefined>();
  const [dateError, setDateError] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | undefined>();

  // An overspent ledger has no cash to spend, not a negative amount of it.
  const availableCash = Math.max(0, ledgerCashBalance);

  async function handleSubmit() {
    if (isSubmitting) return;
    setSubmitError(undefined);
    let valid = true;

    const amount = parseFloat(amountStr);
    if (isNaN(amount) || amount <= 0) {
      setAmountError(GOAL_PURCHASE_FORM_COPY.amountError);
      valid = false;
    } else {
      setAmountError(undefined);
    }

    if (!isCalendarDay(dateStr)) {
      setDateError(GOAL_PURCHASE_FORM_COPY.dateError);
      valid = false;
    } else {
      setDateError(undefined);
    }

    if (!valid) return;

    setIsSubmitting(true);
    try {
      await onSubmit({
        amount,
        date: dateStr,
        description,
        notes,
      });
    } catch {
      setSubmitError(GOAL_PURCHASE_FORM_COPY.submitError);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{GOAL_PURCHASE_FORM_COPY.title}</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            void handleSubmit();
          }}
        >
          <PurchaseAmountField
            availableCash={availableCash}
            error={amountError}
            onChange={(value) => {
              setTypedAmount(value);
              setAmountError(undefined);
            }}
            value={amountStr}
          />

          <PurchaseDetailsFields
            date={dateStr}
            dateError={dateError}
            description={description}
            notes={notes}
            onDateChange={(date) => {
              setDateStr(date);
              setDateError(undefined);
            }}
            onDescriptionChange={setDescription}
            onNotesChange={setNotes}
          />

          {closesGoal && (
            <p className="text-xs text-muted-foreground">
              {GOAL_PURCHASE_FORM_COPY.closesGoalHint}
            </p>
          )}

          <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
            <span>{GOAL_PURCHASE_FORM_COPY.expenseNote(ledgerName)}</span>
            <span className="font-mono font-medium text-foreground">
              {currencyFormatter.format(
                Number.isFinite(parseFloat(amountStr))
                  ? parseFloat(amountStr)
                  : 0,
              )}
            </span>
          </div>

          {submitError !== undefined && (
            <p role="alert" className="text-sm text-destructive">
              {submitError}
            </p>
          )}

          <div className="flex items-center justify-between">
            <Link
              href="/goals"
              className="text-sm text-muted-foreground underline-offset-4 hover:underline"
            >
              {GOAL_PURCHASE_FORM_COPY.cancelButton}
            </Link>
            <Button type="submit" disabled={isSubmitting}>
              {closesGoal
                ? GOAL_PURCHASE_FORM_COPY.submitClosingButton
                : GOAL_PURCHASE_FORM_COPY.submitButton}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
