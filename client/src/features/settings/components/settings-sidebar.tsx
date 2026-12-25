import { ArrowLeft } from "lucide-react";
import { Link, useLocation } from "react-router";
import { AppSidebar } from "@/components/app-sidebar";
import { SettingsLink } from "@/components/settings-link";
import { Button } from "@/components/ui/button";
import { SECTIONS } from "../sections";
import { useActiveSection } from "../use-active-section";

export function SettingsSidebar() {
  const isOverview = useLocation().pathname === "/settings";
  const section = useActiveSection();
  // The other page belongs to the Tasks section.
  const active = isOverview ? section : "tasks";

  return (
    <AppSidebar actions={<SettingsLink />}>
      <Button
        asChild
        variant="ghost"
        size="xl"
        className="-mx-3.5 mt-9 justify-start gap-2.5 px-3.5 text-[15px] text-muted-foreground"
      >
        <Link to="/">
          <ArrowLeft className="size-4.75" strokeWidth={1.75} />
          Back to tasks
        </Link>
      </Button>
      <nav
        aria-label="Settings"
        className="-mx-3.5 mt-4 mb-6 flex flex-col gap-0.5"
      >
        {SECTIONS.map(({ id, title }) => (
          <Button
            key={id}
            asChild
            variant="ghost"
            size="xl"
            className="justify-start px-3.5 font-normal aria-[current]:bg-track aria-[current]:font-semibold"
          >
            <Link
              to={`/settings#${id}`}
              aria-current={id === active ? "location" : undefined}
            >
              {title}
            </Link>
          </Button>
        ))}
      </nav>
    </AppSidebar>
  );
}
