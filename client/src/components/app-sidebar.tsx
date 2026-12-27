import type { Ref } from "react";
import { NavLink } from "react-router";
import { AccountMenu } from "@/components/account-menu";
import { NavItem } from "@/components/nav-item";
import { NAV_PAGES } from "@/components/nav-pages";
import { TaskerLogo } from "@/components/tasker-logo";
import { StreakDisplay } from "@/features/streak/components/streak-display";

interface AppSidebarProps {
  /** The element for what the open page adds, see `SidebarContent`. */
  slotRef: Ref<HTMLDivElement>;
}

export function AppSidebar({ slotRef }: AppSidebarProps) {
  return (
    <aside className="sticky top-0 flex h-svh w-80 flex-none flex-col overflow-x-hidden overflow-y-auto border-r bg-surface px-7 pt-8 pb-5">
      <TaskerLogo />
      <nav aria-label="Pages" className="-mx-3.5 mt-6.5 flex flex-col gap-0.5">
        {NAV_PAGES.map(({ to, name, icon: Icon }) => (
          <NavItem key={to} className="h-10 gap-3">
            <NavLink to={to} end>
              <Icon className="size-4.75" strokeWidth={1.75} />
              {name}
            </NavLink>
          </NavItem>
        ))}
      </nav>
      <div ref={slotRef} />
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-border-strong/70 pt-3">
        <AccountMenu hasName />
        <StreakDisplay />
      </div>
    </aside>
  );
}
