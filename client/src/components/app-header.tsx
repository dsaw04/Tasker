import { NavLink } from "react-router";
import { AccountMenu } from "@/components/account-menu";
import { NavItem } from "@/components/nav-item";
import { NAV_PAGES } from "@/components/nav-pages";
import { TaskerLogo } from "@/components/tasker-logo";
import { StreakDisplay } from "@/features/streak/components/streak-display";

interface AppHeaderProps {
  /** Phones have the pages in the bottom bar instead. */
  hasPages: boolean;
}

/** Top bar on phones and tablets; larger screens have the sidebar instead. */
export function AppHeader({ hasPages }: AppHeaderProps) {
  return (
    <header className="flex h-16 flex-none items-center justify-between px-5 md:h-20 md:px-10">
      <TaskerLogo />
      {hasPages && (
        <nav aria-label="Pages" className="ml-7 flex flex-1 gap-1">
          {NAV_PAGES.map(({ to, name, icon: Icon }) => (
            <NavItem key={to}>
              <NavLink to={to} end>
                <Icon className="size-4.75" strokeWidth={1.75} />
                {name}
              </NavLink>
            </NavItem>
          ))}
        </nav>
      )}
      <div className="flex items-center gap-3.5">
        <StreakDisplay />
        <AccountMenu />
      </div>
    </header>
  );
}
