"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Posture } from "@/lib/firebase/schema/investments";
import { currencyFormatter } from "@/lib/formatters";

import { POSTURE_CARD_COPY } from "./copy";

export interface PostureCardProps {
  /** Actual minus theoretical invested; omitted when not yet known. */
  margin?: number;
  posture: Posture;
}

const POSTURE_LABELS: Record<Posture, string> = {
  [Posture.Aggressive]: POSTURE_CARD_COPY.postureAggressive,
  [Posture.Balanced]: POSTURE_CARD_COPY.postureBalanced,
  [Posture.Conservative]: POSTURE_CARD_COPY.postureConservative,
};

const ALL_POSTURES = [
  Posture.Conservative,
  Posture.Balanced,
  Posture.Aggressive,
];

export function PostureCard({ margin, posture }: PostureCardProps) {
  return (
    <Card className="flex flex-col gap-3 p-4">
      <CardHeader className="p-0">
        <CardTitle className="text-sm font-semibold">
          {POSTURE_CARD_COPY.title}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 p-0">
        <div className="flex gap-2">
          {ALL_POSTURES.map((p) => (
            <span
              key={p}
              aria-current={p === posture ? "true" : undefined}
              className={
                p === posture
                  ? "rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground"
                  : "rounded-full border px-3 py-1 text-xs text-muted-foreground"
              }
            >
              {POSTURE_LABELS[p]}
            </span>
          ))}
        </div>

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
