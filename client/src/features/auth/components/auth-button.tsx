import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type AuthButtonProps = Omit<ComponentProps<typeof Button>, "variant" | "size">;

/** Turns into a flat grey button while disabled, instead of fading out. */
export function SubmitButton({ className, ...props }: AuthButtonProps) {
  return (
    <Button
      type="submit"
      size="xl"
      className={cn(
        "h-12 w-full hover:bg-primary-hover disabled:bg-track disabled:text-muted-foreground disabled:opacity-100",
        className
      )}
      {...props}
    />
  );
}

/** For the other ways to get in. */
export function AlternativeButton({ className, ...props }: AuthButtonProps) {
  return (
    <Button
      type="button"
      variant="outline"
      size="xl"
      className={cn(
        "h-12 w-full gap-2.5 border-border-strong hover:bg-surface",
        className
      )}
      {...props}
    />
  );
}
