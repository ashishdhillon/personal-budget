import { cn } from "@/lib/utils";

export interface BarProps {
  value: number;
  className?: string;
  /**
   * A tick at this percentage, such as a target to compare `value` with. Its
   * background-coloured sides keep it visible over the filled bar and the
   * empty track alike.
   */
  marker?: number;
  /**
   * A segment in a neutral grey, darker than the track, right after `value`:
   * its width as a percentage of the bar, such as a goal's spending ahead of
   * its funding.
   */
  owed?: number;
  /**
   * A segment in the destructive colour, after `value` and `owed`: its width
   * as a percentage of the bar, such as a goal's spending past its target.
   * The segments together fill at most the whole bar.
   */
  overspent?: number;
  "aria-label"?: string;
  /** Read in place of the percentage, as for a bar with several segments. */
  "aria-valuetext"?: string;
}

const clamp = (percent: number) => Math.min(100, Math.max(0, percent));

export function Bar({
  value,
  className,
  marker,
  owed = 0,
  overspent = 0,
  "aria-label": ariaLabel,
  "aria-valuetext": ariaValueText,
}: BarProps) {
  const clampedValue = clamp(value);
  const owedWidth = Math.min(clamp(owed), 100 - clampedValue);
  const overspentWidth = Math.min(
    clamp(overspent),
    100 - clampedValue - owedWidth,
  );
  return (
    <div
      className={cn(
        "relative flex h-2 w-full overflow-hidden rounded-full bg-muted",
        className,
      )}
    >
      <div
        className={cn(
          "h-full shrink-0 rounded-full bg-primary transition-all",
          owedWidth + overspentWidth > 0 && "rounded-r-none",
        )}
        style={{ width: `${clampedValue}%` }}
        role="progressbar"
        aria-label={ariaLabel}
        aria-valuenow={clampedValue}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={ariaValueText}
      />
      {owedWidth > 0 && (
        <div
          data-testid="bar-owed"
          aria-hidden="true"
          className={cn(
            "h-full rounded-full bg-muted-foreground/60 transition-all min-w-1",
            clampedValue > 0 && "rounded-l-none border-l-2 border-background",
            overspentWidth > 0 && "rounded-r-none",
          )}
          style={{ width: `${owedWidth}%` }}
        />
      )}
      {overspentWidth > 0 && (
        <div
          data-testid="bar-overspent"
          aria-hidden="true"
          className={cn(
            "h-full rounded-full bg-destructive transition-all min-w-1",
            clampedValue + owedWidth > 0 &&
              "rounded-l-none border-l-2 border-background",
          )}
          style={{ width: `${overspentWidth}%` }}
        />
      )}
      {marker !== undefined && (
        <div
          data-testid="bar-marker"
          aria-hidden="true"
          className="absolute inset-y-0 box-content w-0.5 -translate-x-1/2 border-x-2 border-background bg-foreground"
          style={{ left: `${clamp(marker)}%` }}
        />
      )}
    </div>
  );
}
