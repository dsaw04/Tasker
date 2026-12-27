import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

const DEFAULT_TRANSITION = {
  type: "spring",
  visualDuration: 0.3,
  bounce: 0.15,
} as const;

interface AppShellProps {
  children: ReactNode;
}

/**
 * Wraps every signed-in page. As tall as the page, or exactly as tall as the
 * screen for one with `data-fills-screen`, which then scrolls on its own.
 */
export function AppShell({ children }: AppShellProps) {
  return (
    <MotionConfig reducedMotion="user" transition={DEFAULT_TRANSITION}>
      <div className="group/shell flex min-h-dvh w-full flex-col has-[[data-fills-screen]]:h-dvh lg:flex-row lg:items-start">
        {children}
      </div>
    </MotionConfig>
  );
}
