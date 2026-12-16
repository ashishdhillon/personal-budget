"use client";

import { useId } from "react";

import { GOAL_LEDGER_FIELD_COPY as COPY } from "@/components/savings-goals/copy";
import { GoalFieldWarning } from "@/components/savings-goals/GoalFieldWarning";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

/** A ledger a goal can belong to. */
export interface GoalLedgerOption {
  id: string;
  name: string;
}

export interface GoalLedgerFieldProps {
  ledgers: GoalLedgerOption[];
  /** The ledger the goal is in now: picking another warns about the move. */
  currentLedgerId: string;
  value: string;
  onChange: (ledgerId: string) => void;
  /** A goal with purchases stays in its ledger, where their expenses are. */
  isLocked?: boolean;
}

/** Picks the ledger a goal belongs to. */
export function GoalLedgerField({
  ledgers,
  currentLedgerId,
  value,
  onChange,
  isLocked = false,
}: GoalLedgerFieldProps) {
  const selectId = useId();
  const hintId = `${selectId}-hint`;
  const isMoving = !isLocked && value !== currentLedgerId;

  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={selectId}>{COPY.label}</Label>
      <Select
        id={selectId}
        value={value}
        disabled={isLocked}
        aria-describedby={isLocked || isMoving ? hintId : undefined}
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
      {isLocked && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {COPY.lockedHint}
        </p>
      )}
      {isMoving && (
        <GoalFieldWarning id={hintId}>{COPY.moveWarning}</GoalFieldWarning>
      )}
    </div>
  );
}
