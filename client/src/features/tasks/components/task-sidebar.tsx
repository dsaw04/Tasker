import { TaskerLogo } from "@/components/tasker-logo";
import { StreakDisplay } from "@/features/streak/components/streak-display";
import { ThemeMenu } from "@/features/theme/theme-menu";
import type { DayFilterProps } from "../calendar-days";
import { LogoutButton, type LogoutButtonProps } from "./logout-button";
import { SidebarCalendar } from "./sidebar-calendar";

interface TaskSidebarProps extends DayFilterProps {
  logoutProps: LogoutButtonProps;
}

export function TaskSidebar({ logoutProps, ...dayFilter }: TaskSidebarProps) {
  return (
    <aside className="sticky top-0 flex h-svh w-80 flex-none flex-col overflow-x-hidden overflow-y-auto border-r bg-surface px-7 pt-8 pb-6">
      <TaskerLogo />
      <SidebarCalendar {...dayFilter} />
      <div className="mt-auto flex items-center justify-between border-t border-border-strong/70 pt-4">
        <StreakDisplay />
        <div className="flex items-center gap-1">
          <ThemeMenu />
          <LogoutButton {...logoutProps} />
        </div>
      </div>
    </aside>
  );
}
