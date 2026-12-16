"use client";

import { TARGET_FLOAT_FIELD_COPY } from "@/components/accounts/TargetFloatField.copy";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface TargetFloatFieldProps {
  error: string | undefined;
  hint?: string;
  id: string;
  onChange: (value: string) => void;
  value: string;
}

export function TargetFloatField({
  error,
  hint,
  id,
  onChange,
  value,
}: TargetFloatFieldProps) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [
    ...(hint !== undefined ? [hintId] : []),
    ...(error !== undefined ? [errorId] : []),
  ].join(" ");

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{TARGET_FLOAT_FIELD_COPY.label}</Label>
      {/* Text, because a number input reports a typo as blank. */}
      <Input
        id={id}
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
        }}
        placeholder={TARGET_FLOAT_FIELD_COPY.placeholder}
        aria-invalid={error !== undefined}
        aria-describedby={describedBy === "" ? undefined : describedBy}
      />
      {hint !== undefined && (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {error !== undefined && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
