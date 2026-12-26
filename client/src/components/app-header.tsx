import type { ReactNode } from "react";
import { TaskerLogo } from "@/components/tasker-logo";
import { StreakDisplay } from "@/features/streak/components/streak-display";
import { cn } from "@/lib/utils";

interface AppHeaderProps {
  /** Buttons after the streak. */
  actions: ReactNode;
  className?: string;
}

/** Top bar on phones and tablets; larger screens have the sidebar instead. */
export function AppHeader({ actions, className }: AppHeaderProps) {
  return (
    <header
      className={cn(
        "flex h-16 flex-none items-center justify-between px-5 md:h-20 md:px-10",
        className
      )}
    >
      <TaskerLogo />
      <div className="flex items-center gap-2.5 md:gap-5">
        <StreakDisplay />
        <div className="flex items-center gap-1">{actions}</div>
      </div>
    </header>
  );
}
