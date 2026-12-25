import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TONE_CLASSES = {
  primary: "hover:bg-primary-hover",
  outline: "border-border-strong hover:bg-surface",
  danger:
    "border-destructive/40 bg-transparent text-destructive hover:bg-overdue hover:text-destructive",
  destructive: "bg-destructive hover:bg-destructive/85",
};

interface SettingsButtonProps
  extends Omit<ComponentProps<typeof Button>, "variant" | "size"> {
  tone?: keyof typeof TONE_CLASSES;
}

/** Turns into a flat grey button while disabled, instead of fading out. */
export function SettingsButton({
  tone = "primary",
  className,
  ...props
}: SettingsButtonProps) {
  return (
    <Button
      type="button"
      size="xl"
      variant={tone === "outline" || tone === "danger" ? "outline" : "default"}
      className={cn(
        "flex-none px-4 text-[15px] disabled:bg-track disabled:text-muted-foreground disabled:opacity-100",
        TONE_CLASSES[tone],
        className
      )}
      {...props}
    />
  );
}
