"use client";

import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { currencyFormatter } from "@/lib/formatters";

import { GOAL_PURCHASE_FORM_COPY } from "./copy";
import { FinalPurchaseField } from "./FinalPurchaseField";
import { PurchaseAmountField } from "./PurchaseAmountField";

export interface PurchaseFormData {
  amount: number;
  date: Date;
  description: string;
  isFinalPurchase: boolean;
  notes: string;
}

export interface GoalPurchaseFormProps {
  /**
   * What is left of the goal's target to spend: the pre-filled amount, and
   * the amount at which the purchase is taken as the final one.
   */
  defaultAmount: number;
  /** The ledger's cash, to warn when the purchase would take more. */
  ledgerCashBalance: number;
  ledgerName: string;
  onSubmit: (data: PurchaseFormData) => Promise<void> | void;
  /**
   * Leave the amount empty instead of pre-filling what is left. Used after a
   * purchase is recorded, so a second click cannot close the goal by accident.
   */
  startBlank?: boolean;
}

function localDateString(d: Date): string {
  const year = String(d.getFullYear());
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function GoalPurchaseForm({
  defaultAmount,
  ledgerCashBalance,
  ledgerName,
  onSubmit,
  startBlank = false,
}: GoalPurchaseFormProps) {
  const [amountStr, setAmountStr] = useState(
    !startBlank && defaultAmount > 0 ? String(defaultAmount) : "",
  );
  const [dateStr, setDateStr] = useState(localDateString(new Date()));
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  // Paying what is left of the goal closes it, unless the user says otherwise.
  const [finalPurchaseChoice, setFinalPurchaseChoice] = useState<
    boolean | undefined
  >();
  const [amountError, setAmountError] = useState<string | undefined>();
  const [dateError, setDateError] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | undefined>();

  const isFinalPurchase =
    finalPurchaseChoice ??
    (defaultAmount > 0 && parseFloat(amountStr) >= defaultAmount);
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

    const date = new Date(`${dateStr}T00:00:00`);
    if (!dateStr || isNaN(date.getTime())) {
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
        date,
        description,
        isFinalPurchase,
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
              setAmountStr(value);
              setAmountError(undefined);
            }}
            value={amountStr}
          />

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="purchase-date">
              {GOAL_PURCHASE_FORM_COPY.dateLabel}
            </Label>
            <Input
              id="purchase-date"
              type="date"
              value={dateStr}
              onChange={(e) => {
                setDateStr(e.target.value);
                setDateError(undefined);
              }}
              aria-invalid={dateError !== undefined}
              aria-describedby={
                dateError !== undefined ? "purchase-date-error" : undefined
              }
            />
            {dateError !== undefined && (
              <p
                id="purchase-date-error"
                role="alert"
                className="text-xs text-destructive"
              >
                {dateError}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="purchase-summary">
              {GOAL_PURCHASE_FORM_COPY.summaryLabel}
            </Label>
            <Input
              id="purchase-summary"
              placeholder={GOAL_PURCHASE_FORM_COPY.summaryPlaceholder}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
              }}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="purchase-notes">
              {GOAL_PURCHASE_FORM_COPY.notesLabel}
            </Label>
            <Textarea
              id="purchase-notes"
              rows={4}
              placeholder={GOAL_PURCHASE_FORM_COPY.notesPlaceholder}
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
              }}
            />
          </div>

          <FinalPurchaseField
            checked={isFinalPurchase}
            onCheckedChange={setFinalPurchaseChoice}
          />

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
              {isFinalPurchase
                ? GOAL_PURCHASE_FORM_COPY.submitFinalButton
                : GOAL_PURCHASE_FORM_COPY.submitButton}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
