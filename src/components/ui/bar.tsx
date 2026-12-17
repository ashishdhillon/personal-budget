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
   * A second segment, in the destructive colour, right after `value`: its
   * width as a percentage of the bar, such as a goal's spending past its
   * target. `value` and `overspent` together fill at most the whole bar.
   */
  overspent?: number;
  "aria-label"?: string;
  /** Read in place of the percentage, as for a bar with two segments. */
  "aria-valuetext"?: string;
}

const clamp = (percent: number) => Math.min(100, Math.max(0, percent));

export function Bar({
  value,
  className,
  marker,
  overspent = 0,
  "aria-label": ariaLabel,
  "aria-valuetext": ariaValueText,
}: BarProps) {
  const clampedValue = clamp(value);
  const overspentWidth = Math.min(clamp(overspent), 100 - clampedValue);
  return (
    <div
      className={cn(
        "relative flex h-2 w-full overflow-hidden rounded-full bg-muted",
        className,
      )}
    >
      <div
        className={cn(
          "h-full rounded-full bg-primary transition-all",
          overspentWidth > 0 && "rounded-r-none",
        )}
        style={{ width: `${clampedValue}%` }}
        role="progressbar"
        aria-label={ariaLabel}
        aria-valuenow={clampedValue}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={ariaValueText}
      />
      {overspentWidth > 0 && (
        <div
          data-testid="bar-overspent"
          aria-hidden="true"
          className={cn(
            "h-full rounded-full bg-destructive transition-all",
            clampedValue > 0 && "rounded-l-none border-l-2 border-background",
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
