"use client";

import { GOAL_KIND_FIELD_COPY as COPY } from "@/components/savings-goals/GoalKindField.copy";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import type { SavingsGoalKind } from "@/lib/firebase/schema/savings-goals";

export interface GoalKindFieldProps {
  /** Distinguishes the field's ids when more than one is on a page. */
  id: string;
  value: SavingsGoalKind;
  onChange: (kind: SavingsGoalKind) => void;
  disabled?: boolean;
  /** Offer single-purchase as unavailable, for a goal that has purchases. */
  singleLocked?: boolean;
}

/** Whether a goal is paid for in one purchase or several. */
export function GoalKindField({
  id,
  value,
  onChange,
  disabled = false,
  singleLocked = false,
}: GoalKindFieldProps) {
  const hint =
    value === "multi"
      ? singleLocked
        ? COPY.singleLockedHint
        : COPY.multiHint
      : COPY.singleHint;

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{COPY.label}</Label>
      <Select
        id={id}
        value={value}
        disabled={disabled}
        aria-describedby={`${id}-hint`}
        onChange={(e) => {
          onChange(e.target.value === "multi" ? "multi" : "single");
        }}
      >
        <option value="single" disabled={singleLocked}>
          {COPY.singleOption}
        </option>
        <option value="multi">{COPY.multiOption}</option>
      </Select>
      <p id={`${id}-hint`} className="text-xs text-muted-foreground">
        {hint}
      </p>
    </div>
  );
}
