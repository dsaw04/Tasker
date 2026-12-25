import { AppSidebar } from "@/components/app-sidebar";
import { SettingsLink } from "@/components/settings-link";
import type { DayFilterProps } from "../calendar-days";
import { LogoutButton, type LogoutButtonProps } from "./logout-button";
import { SidebarCalendar } from "./sidebar-calendar";

interface TaskSidebarProps extends DayFilterProps {
  logoutProps: LogoutButtonProps;
}

export function TaskSidebar({ logoutProps, ...dayFilter }: TaskSidebarProps) {
  return (
    <AppSidebar
      actions={
        <>
          <SettingsLink />
          <LogoutButton {...logoutProps} />
        </>
      }
    >
      <SidebarCalendar {...dayFilter} />
    </AppSidebar>
  );
}
