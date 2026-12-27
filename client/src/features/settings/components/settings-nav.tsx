import { Link, useLocation } from "react-router";
import { NavItem } from "@/components/nav-item";
import { SECTIONS } from "../sections";
import { useActiveSection } from "../use-active-section";

/** The sections, in the sidebar. */
export function SettingsNav() {
  const isOverview = useLocation().pathname === "/settings";
  const section = useActiveSection();
  // The other page belongs to the Tasks section.
  const active = isOverview ? section : "tasks";

  return (
    <>
      <p className="mb-2 text-sm/5 font-semibold text-muted-foreground">
        Settings
      </p>
      <nav aria-label="Settings" className="-mx-3.5 flex flex-col gap-0.5">
        {SECTIONS.map(({ id, title }) => (
          <NavItem key={id} className="h-10">
            <Link
              to={`/settings#${id}`}
              aria-current={id === active ? "location" : undefined}
            >
              {title}
            </Link>
          </NavItem>
        ))}
      </nav>
    </>
  );
}
