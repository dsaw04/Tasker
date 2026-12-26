import { AppSidebar } from "@/components/app-sidebar";
import { SettingsLink } from "@/components/settings-link";
import { LogoutButton, type LogoutButtonProps } from "./logout-button";
import { SidebarCalendar, type SidebarCalendarProps } from "./sidebar-calendar";

interface TaskSidebarProps extends SidebarCalendarProps {
  logoutProps: LogoutButtonProps;
}

export function TaskSidebar({ logoutProps, ...calendarProps }: TaskSidebarProps) {
  return (
    <AppSidebar
      actions={
        <>
          <SettingsLink />
          <LogoutButton {...logoutProps} />
        </>
      }
    >
      <SidebarCalendar {...calendarProps} />
    </AppSidebar>
  );
}
