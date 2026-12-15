"use client";

import { Info } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export interface InfoTooltipProps {
  /** The text that carries the hover information. */
  children: ReactNode;
  className?: string;
  /** The information shown on hover, focus or tap, and read by screen readers. */
  label: string;
}

/**
 * Text with more information on hover. Use it for every piece of hover-only
 * information instead of a `title` attribute: it opens at once on hover or
 * keyboard focus, opens on tap where there is no hover, and its dotted
 * underline and info icon show that more information is available. Screen
 * readers read the label as part of the text.
 */
export function InfoTooltip({ children, className, label }: InfoTooltipProps) {
  // Controlled so a tap opens it: Base UI tooltips ignore touch. A second tap
  // closes it again; a mouse click keeps it open, as hovering already opened
  // it. Pressing outside or Escape closes it either way.
  const [open, setOpen] = useState(false);
  // The kind of pointer that started the current click. Read from
  // pointerdown, because not every browser says on the click itself.
  const pointerType = useRef("");
  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      <TooltipTrigger
        closeOnClick={false}
        onPointerDown={(event) => {
          pointerType.current = event.pointerType;
        }}
        onClick={() => {
          const isTap = pointerType.current === "touch";
          // A keyboard click has no pointerdown, so it must not reuse this.
          pointerType.current = "";
          setOpen((wasOpen) => (isTap ? !wasOpen : true));
        }}
        className={cn(
          "inline-flex cursor-help items-center gap-0.5 rounded-sm underline decoration-dotted underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring",
          className,
        )}
      >
        {children}
        <Info aria-hidden="true" className="size-3 shrink-0" />
        <span className="sr-only"> {label}</span>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
