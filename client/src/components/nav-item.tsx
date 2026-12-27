import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** The look of a link in the sidebar or header. Goes around the link itself. */
export function NavItem({ className, ...props }: ComponentProps<typeof Button>) {
  return (
    <Button
      asChild
      variant="ghost"
      size="xl"
      className={cn(
        "justify-start px-3.5 font-normal focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-[current]:bg-track aria-[current]:font-semibold [&_svg]:text-muted-foreground aria-[current]:[&_svg]:text-primary",
        className
      )}
      {...props}
    />
  );
}
