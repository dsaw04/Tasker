import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface IconButtonProps extends ComponentProps<typeof Button> {
  /** Accessible name of the button. */
  label: string;
  /** Tooltip text; defaults to the label. */
  tooltip?: string;
}

/** Icon-only button with a tooltip. Works as an `asChild` trigger. */
export function IconButton({ label, tooltip, ...props }: IconButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        asChild
        // Closing a dialog returns focus here; don't pop the tooltip open then.
        onFocus={(event) => {
          if (!event.currentTarget.matches(":focus-visible")) {
            event.preventDefault();
          }
        }}
      >
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={label}
          {...props}
        />
      </TooltipTrigger>
      <TooltipContent side="bottom">{tooltip ?? label}</TooltipContent>
    </Tooltip>
  );
}
