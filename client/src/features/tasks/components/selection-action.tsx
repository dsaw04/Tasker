import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";

interface SelectionActionProps extends ComponentProps<typeof Button> {
  icon: LucideIcon;
}

/** Looks like a tab of the bottom bar on phones. Works as an `asChild` trigger. */
export function SelectionAction({
  icon: Icon,
  children,
  ...props
}: SelectionActionProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="xl"
      className="max-md:h-14 max-md:flex-1 max-md:flex-col max-md:gap-1 max-md:px-0 max-md:text-[13px]/4 md:h-10 md:rounded-[9px] md:px-3 md:text-[15px] md:hover:bg-foreground/6"
      {...props}
    >
      <Icon
        className="size-5.5 md:size-4.5 md:text-muted-foreground"
        strokeWidth={1.75}
      />
      {children}
    </Button>
  );
}
