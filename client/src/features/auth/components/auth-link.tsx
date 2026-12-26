import type { ComponentProps } from "react";
import { Link } from "react-router";
import { cn } from "@/lib/utils";

export function AuthLink({ className, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      className={cn(
        "rounded-sm text-[15px]/6 font-medium text-primary underline decoration-1 underline-offset-3 transition-colors outline-none hover:text-primary-hover focus-visible:ring-3 focus-visible:ring-ring/50",
        className
      )}
      {...props}
    />
  );
}

interface AuthPromptProps extends ComponentProps<typeof Link> {
  /** What comes before the link, e.g. a question. */
  text: string;
}

/** The line at the end of a form that leads to another auth page. */
export function AuthPrompt({ text, ...linkProps }: AuthPromptProps) {
  return (
    <p className="text-[15px]/6 text-muted-foreground">
      {text} <AuthLink {...linkProps} />
    </p>
  );
}
