import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface FilterBarButtonProps extends ComponentProps<typeof Button> {
  icon: LucideIcon;
  /** Whether it changes what the list shows right now. */
  isOn?: boolean;
}

/** One of the controls in the filter bar. Works as an `asChild` trigger. */
export function FilterBarButton({
  icon: Icon,
  isOn = false,
  className,
  children,
  ...props
}: FilterBarButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="xl"
      className={cn(
        "rounded-[9px] px-1.5 text-[15px] aria-expanded:bg-track max-md:min-w-0 max-md:flex-auto md:h-10 md:px-3",
        isOn && "bg-track font-semibold",
        className
      )}
      {...props}
    >
      <Icon
        className={cn("size-4.5", isOn ? "text-primary" : "text-muted-foreground")}
        strokeWidth={1.75}
      />
      {children}
    </Button>
  );
}
