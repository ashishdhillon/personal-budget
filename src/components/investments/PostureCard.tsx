"use client";

import { useId, useState } from "react";

import { POSTURE_CARD_COPY } from "@/components/investments/copy";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Posture } from "@/lib/firebase/schema/investments";

export interface PostureCardProps {
  /** Show every option from the start, rather than only the current posture. */
  defaultExpanded?: boolean;
  /** Why the last choice couldn't be saved. */
  error?: string;
  isSaving?: boolean;
  onPostureChange: (posture: Posture) => void;
  posture: Posture;
}

const POSTURES: Record<
  Posture,
  { description: string; label: string; summary: string }
> = {
  [Posture.Aggressive]: {
    description: POSTURE_CARD_COPY.postureAggressiveDescription,
    label: POSTURE_CARD_COPY.postureAggressive,
    summary: POSTURE_CARD_COPY.postureAggressiveSummary,
  },
  [Posture.Balanced]: {
    description: POSTURE_CARD_COPY.postureBalancedDescription,
    label: POSTURE_CARD_COPY.postureBalanced,
    summary: POSTURE_CARD_COPY.postureBalancedSummary,
  },
  [Posture.Conservative]: {
    description: POSTURE_CARD_COPY.postureConservativeDescription,
    label: POSTURE_CARD_COPY.postureConservative,
    summary: POSTURE_CARD_COPY.postureConservativeSummary,
  },
};

// From least to most invested.
const POSTURE_ORDER = [
  Posture.Conservative,
  Posture.Balanced,
  Posture.Aggressive,
];

/**
 * The posture, compact: its name and a one-line summary. Expanding it shows
 * every option with its description, to choose another.
 */
export function PostureCard({
  defaultExpanded = false,
  error,
  isSaving = false,
  onPostureChange,
  posture,
}: PostureCardProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const optionsId = useId();
  const current = POSTURES[posture];

  return (
    <Card className="flex flex-col gap-3 p-4">
      <CardHeader className="flex flex-row items-start justify-between gap-4 p-0">
        <div className="flex flex-col gap-1">
          <CardTitle className="text-sm font-semibold">
            {POSTURE_CARD_COPY.title}
          </CardTitle>
          <p className="text-lg font-semibold">{current.label}</p>
          <p className="text-sm text-muted-foreground">{current.summary}</p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          aria-controls={optionsId}
          aria-expanded={isExpanded}
          onClick={() => {
            setIsExpanded(!isExpanded);
          }}
        >
          {isExpanded ? POSTURE_CARD_COPY.done : POSTURE_CARD_COPY.change}
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 p-0">
        <ul id={optionsId} hidden={!isExpanded} className="flex flex-col gap-3">
          {POSTURE_ORDER.map((value) => (
            <li key={value} className="flex flex-col items-start gap-1">
              <Button
                type="button"
                size="sm"
                variant={value === posture ? "default" : "outline"}
                aria-describedby={`posture-${value}-description`}
                aria-pressed={value === posture}
                className="aria-disabled:opacity-50"
                disabled={isSaving}
                focusableWhenDisabled
                onClick={() => {
                  if (value !== posture) onPostureChange(value);
                }}
              >
                {POSTURES[value].label}
              </Button>
              <p
                id={`posture-${value}-description`}
                className="text-xs text-muted-foreground"
              >
                {POSTURES[value].description}
              </p>
            </li>
          ))}
        </ul>

        {error !== undefined && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
