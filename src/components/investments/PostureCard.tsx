"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Posture } from "@/lib/firebase/schema/investments";
import { currencyFormatter } from "@/lib/formatters";

import { POSTURE_CARD_COPY } from "./copy";

export interface PostureCardProps {
  /** Why the last choice couldn't be saved. */
  error?: string;
  isSaving?: boolean;
  /** Actual minus theoretical invested; omitted when not yet known. */
  margin?: number;
  onPostureChange: (posture: Posture) => void;
  posture: Posture;
}

const POSTURE_OPTIONS = [
  {
    description: POSTURE_CARD_COPY.postureConservativeDescription,
    label: POSTURE_CARD_COPY.postureConservative,
    value: Posture.Conservative,
  },
  {
    description: POSTURE_CARD_COPY.postureBalancedDescription,
    label: POSTURE_CARD_COPY.postureBalanced,
    value: Posture.Balanced,
  },
  {
    description: POSTURE_CARD_COPY.postureAggressiveDescription,
    label: POSTURE_CARD_COPY.postureAggressive,
    value: Posture.Aggressive,
  },
];

export function PostureCard({
  error,
  isSaving = false,
  margin,
  onPostureChange,
  posture,
}: PostureCardProps) {
  return (
    <Card className="flex flex-col gap-3 p-4">
      <CardHeader className="p-0">
        <CardTitle className="text-sm font-semibold">
          {POSTURE_CARD_COPY.title}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 p-0">
        <ul className="flex flex-col gap-3">
          {POSTURE_OPTIONS.map(({ description, label, value }) => (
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
                {label}
              </Button>
              <p
                id={`posture-${value}-description`}
                className="text-xs text-muted-foreground"
              >
                {description}
              </p>
            </li>
          ))}
        </ul>

        {error !== undefined && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        {margin !== undefined && (
          <dl className="flex justify-between text-sm">
            <dt className="text-muted-foreground">
              {POSTURE_CARD_COPY.margin}
            </dt>
            <dd className="font-mono font-medium">
              {currencyFormatter.format(margin)}
            </dd>
          </dl>
        )}
      </CardContent>
    </Card>
  );
}
