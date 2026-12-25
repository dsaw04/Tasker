import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const DEFAULT_TRANSITION = {
  type: "spring",
  visualDuration: 0.3,
  bounce: 0.15,
} as const;

interface AppShellProps {
  children: ReactNode;
  className?: string;
}

/** Wraps every signed-in page. `data-theme` selects their palette. */
export function AppShell({ children, className }: AppShellProps) {
  return (
    <MotionConfig reducedMotion="user" transition={DEFAULT_TRANSITION}>
      <div
        data-theme="app"
        className={cn(
          "flex w-full flex-col lg:flex-row lg:items-start",
          className
        )}
      >
        {children}
      </div>
    </MotionConfig>
  );
}
