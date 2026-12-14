import { Posture } from "@/lib/firebase/schema/investments";

export interface PostureRecommendationInput {
  baseRecommendation: number;
  margin: number;
  posture: Posture;
}

/**
 * Whether `posture` can adjust `baseRecommendation` by margin at all: never for
 * an Aggressive buy, never for a Conservative sell, and never for a hold.
 */
export function postureCanUseMargin({
  baseRecommendation,
  posture,
}: Omit<PostureRecommendationInput, "margin">): boolean {
  return (
    baseRecommendation !== 0 &&
    !(posture === Posture.Aggressive && baseRecommendation > 0) &&
    !(posture === Posture.Conservative && baseRecommendation < 0)
  );
}

/**
 * Adjusts a base monthly investment recommendation according to the user's
 * selected reconciliation posture and the current investment margin.
 *
 * Posture rules:
 * - Aggressive: buy recommendations are always returned at the full base
 *   amount; offset sell recommendations by negative margin (user is behind).
 * - Balanced: offset buy recommendations by positive margin (user is ahead);
 *   offset sell recommendations by negative margin (user is behind).
 * - Conservative: offset buy recommendations by positive margin;
 *   sell recommendations are always returned at the full base amount.
 *
 * A positive return value signals a buy; a negative value signals a sell.
 */
export function applyPostureAdjustment({
  baseRecommendation,
  margin,
  posture,
}: PostureRecommendationInput): number {
  if (!postureCanUseMargin({ baseRecommendation, posture })) {
    return baseRecommendation;
  }

  if (baseRecommendation > 0 && margin > 0) {
    // Only Balanced and Conservative buys get here
    return Math.max(0, baseRecommendation - margin);
  }

  if (baseRecommendation < 0 && margin < 0) {
    // Only Balanced and Aggressive sells get here
    return Math.min(0, baseRecommendation - margin);
  }

  return baseRecommendation;
}
