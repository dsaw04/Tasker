import type { ReactNode } from "react";
import { TaskerLogo } from "@/components/tasker-logo";
import { StreakDisplay } from "@/features/streak/components/streak-display";

interface AppSidebarProps {
  children: ReactNode;
  /** Buttons at the bottom, next to the streak. */
  actions: ReactNode;
}

export function AppSidebar({ children, actions }: AppSidebarProps) {
  return (
    <aside className="sticky top-0 flex h-svh w-80 flex-none flex-col overflow-x-hidden overflow-y-auto border-r bg-surface px-7 pt-8 pb-6">
      <TaskerLogo />
      {children}
      <div className="mt-auto flex items-center justify-between border-t border-border-strong/70 pt-4">
        <StreakDisplay />
        <div className="flex items-center gap-1">{actions}</div>
      </div>
    </aside>
  );
}
