"use client";

import { GOAL_PURCHASE_FORM_COPY } from "@/components/goal-purchase/copy";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export interface PurchaseDetailsFieldsProps {
  date: string;
  dateError: string | undefined;
  description: string;
  notes: string;
  onDateChange: (date: string) => void;
  onDescriptionChange: (description: string) => void;
  onNotesChange: (notes: string) => void;
}

/** A purchase's date, summary and notes, as the purchase form edits them. */
export function PurchaseDetailsFields({
  date,
  dateError,
  description,
  notes,
  onDateChange,
  onDescriptionChange,
  onNotesChange,
}: PurchaseDetailsFieldsProps) {
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="purchase-date">
          {GOAL_PURCHASE_FORM_COPY.dateLabel}
        </Label>
        <Input
          id="purchase-date"
          type="date"
          value={date}
          onChange={(e) => {
            onDateChange(e.target.value);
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
            onDescriptionChange(e.target.value);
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
            onNotesChange(e.target.value);
          }}
        />
      </div>
    </>
  );
}
