"use client";

import { cn } from "@/lib/utils";

const DOT_COUNT = 8;
const RING_RADIUS = 9;
const DOT_RADIUS = 2;
const CHASE_STEP_MS = 100;

/** The dots' centres, evenly spaced on the ring in a 24-unit box. */
const DOTS = Array.from({ length: DOT_COUNT }, (_, index) => {
  const angle = (index / DOT_COUNT) * 2 * Math.PI - Math.PI / 2;
  return {
    cx: 12 + RING_RADIUS * Math.cos(angle),
    cy: 12 + RING_RADIUS * Math.sin(angle),
    index,
  };
});

export interface SaveDotRingProps {
  /** Names the state for screen readers. */
  label: string;
  /**
   * `pulse` while an edit waits to be sent: the dots brighten and dim together.
   * `chase` while it saves: each fades in turn, a trail around the ring.
   */
  motion: "chase" | "pulse";
}

/**
 * A ring of eight dots, one mark for an edit waiting and being saved. Only its
 * animation changes between the two, so the mark never jumps. With reduced
 * motion the dots hold still: dim while waiting, full while saving.
 */
export function SaveDotRing({ label, motion }: SaveDotRingProps) {
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox="0 0 24 24"
      className="size-4 fill-current"
    >
      {DOTS.map(({ cx, cy, index }) => (
        <circle
          key={index}
          cx={cx}
          cy={cy}
          r={DOT_RADIUS}
          className={cn(
            motion === "pulse"
              ? "motion-safe:animate-save-pulse motion-reduce:opacity-40"
              : "motion-safe:animate-save-chase",
          )}
          // Started part-way through, so the trail is already whole.
          style={
            motion === "chase"
              ? {
                  animationDelay: `${String((index - DOT_COUNT) * CHASE_STEP_MS)}ms`,
                }
              : undefined
          }
        />
      ))}
    </svg>
  );
}
