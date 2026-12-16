"use client";

import { useId } from "react";

import { GOAL_LEDGER_FIELD_COPY as COPY } from "@/components/savings-goals/copy";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

/** A ledger a goal can belong to. */
export interface GoalLedgerOption {
  id: string;
  name: string;
}

export interface GoalLedgerFieldProps {
  ledgers: GoalLedgerOption[];
  value: string;
  onChange: (ledgerId: string) => void;
  /** A goal with purchases stays in its ledger, where their expenses are. */
  isLocked?: boolean;
}

/** Picks the ledger a goal belongs to. */
export function GoalLedgerField({
  ledgers,
  value,
  onChange,
  isLocked = false,
}: GoalLedgerFieldProps) {
  const selectId = useId();
  const hintId = `${selectId}-hint`;

  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={selectId}>{COPY.label}</Label>
      <Select
        id={selectId}
        value={value}
        disabled={isLocked}
        aria-describedby={hintId}
        onChange={(e) => {
          onChange(e.target.value);
        }}
      >
        {ledgers.map((ledger) => (
          <option key={ledger.id} value={ledger.id}>
            {ledger.name}
          </option>
        ))}
      </Select>
      <p id={hintId} className="text-xs text-muted-foreground">
        {isLocked ? COPY.lockedHint : COPY.moveHint}
      </p>
    </div>
  );
}
