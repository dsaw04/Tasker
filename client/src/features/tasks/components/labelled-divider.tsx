import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface LabelledDividerProps {
  children: ReactNode;
  className?: string;
}

/** A label with a thin line after it, for where a new day or month begins. */
export function LabelledDivider({ children, className }: LabelledDividerProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 text-[13px]/4 text-muted-foreground",
        className
      )}
    >
      {children}
      <span className="h-px flex-1 bg-border-strong" />
    </div>
  );
}
