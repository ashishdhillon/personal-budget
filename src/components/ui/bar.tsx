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
  "aria-label"?: string;
}

const clamp = (percent: number) => Math.min(100, Math.max(0, percent));

export function Bar({
  value,
  className,
  marker,
  "aria-label": ariaLabel,
}: BarProps) {
  const clampedValue = clamp(value);
  return (
    <div
      className={cn(
        "relative h-2 w-full overflow-hidden rounded-full bg-muted",
        className,
      )}
    >
      <div
        className="h-full rounded-full bg-primary transition-all"
        style={{ width: `${clampedValue}%` }}
        role="progressbar"
        aria-label={ariaLabel}
        aria-valuenow={clampedValue}
        aria-valuemin={0}
        aria-valuemax={100}
      />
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
