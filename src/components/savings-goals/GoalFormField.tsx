"use client";

import type { ComponentPropsWithoutRef } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface GoalFormFieldProps extends Omit<
  ComponentPropsWithoutRef<typeof Input>,
  "id" | "onChange"
> {
  id: string;
  label: string;
  error: string | undefined;
  onValueChange: (value: string) => void;
}

/** A labelled input in a goal form, with its validation error under it. */
export function GoalFormField({
  id,
  label,
  error,
  onValueChange,
  ...inputProps
}: GoalFormFieldProps) {
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id}>{label}</Label>
      <Input
        {...inputProps}
        id={id}
        onChange={(e) => {
          onValueChange(e.target.value);
        }}
        aria-invalid={error !== undefined}
        aria-describedby={error !== undefined ? errorId : undefined}
      />
      {error !== undefined && (
        <p id={errorId} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
