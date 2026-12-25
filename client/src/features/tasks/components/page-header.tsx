import { TaskerLogo } from "@/components/tasker-logo";
import { StreakDisplay } from "@/features/streak/components/streak-display";
import { ThemeMenu } from "@/features/theme/theme-menu";
import { LogoutButton, type LogoutButtonProps } from "./logout-button";

/** Top bar on phones and tablets; larger screens have the sidebar instead. */
export function PageHeader(logoutProps: LogoutButtonProps) {
  return (
    <header className="flex h-16 flex-none items-center justify-between px-5 md:h-20 md:px-10">
      <TaskerLogo />
      <div className="flex items-center gap-2.5 md:gap-5">
        <StreakDisplay />
        <div className="flex items-center gap-1">
          <ThemeMenu />
          <LogoutButton {...logoutProps} />
        </div>
      </div>
    </header>
  );
}
