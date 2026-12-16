"use client";

import { useState } from "react";

import { TargetFloatField } from "@/components/accounts/TargetFloatField";
import { TARGET_FLOAT_FIELD_COPY } from "@/components/accounts/TargetFloatField.copy";
import { Button } from "@/components/ui/button";

export interface AdvancedTargetFloatProps {
  error: string | undefined;
  id: string;
  onChange: (value: string) => void;
  value: string;
}

/**
 * A Long-term account's optional target float, collapsed unless it already has
 * a value. An error expands it, so an invalid value is never hidden.
 */
export function AdvancedTargetFloat({
  error,
  id,
  onChange,
  value,
}: AdvancedTargetFloatProps) {
  const [isExpanded, setIsExpanded] = useState(value !== "");
  if (error !== undefined && !isExpanded) setIsExpanded(true);
  const sectionId = `${id}-advanced`;

  return (
    <div className="flex flex-col items-start gap-3">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-controls={isExpanded ? sectionId : undefined}
        aria-expanded={isExpanded}
        onClick={() => {
          setIsExpanded(!isExpanded);
        }}
      >
        {TARGET_FLOAT_FIELD_COPY.advancedToggle}
      </Button>
      {isExpanded && (
        <div id={sectionId} className="w-full">
          <TargetFloatField
            error={error}
            hint={TARGET_FLOAT_FIELD_COPY.advancedHint}
            id={id}
            onChange={onChange}
            value={value}
          />
        </div>
      )}
    </div>
  );
}
