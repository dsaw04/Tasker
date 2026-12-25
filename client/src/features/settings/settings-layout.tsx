import { useLayoutEffect, useState } from "react";
import { Outlet, useLocation } from "react-router";
import { AppHeader } from "@/components/app-header";
import { AppShell } from "@/components/app-shell";
import { SettingsLink } from "@/components/settings-link";
import { useMediaQuery } from "@/lib/use-media-query";
import { SettingsSidebar } from "./components/settings-sidebar";
import { getMockPastTasks } from "./mock-data";
import type { PastTasksContext, Retention } from "./past-tasks";
import { SHOWS_PREVIEWS } from "./previews";

export default function SettingsLayout() {
  const hasSidebar = useMediaQuery("(min-width: 64rem)");
  const [pastTasks, setPastTasks] = useState(() =>
    SHOWS_PREVIEWS ? getMockPastTasks() : []
  );
  const [retention, setRetention] = useState<Retention>("month");

  // The router leaves scrolling to us: to the linked section, or to the top.
  const { pathname, hash, key } = useLocation();
  useLayoutEffect(() => {
    const section = hash && document.getElementById(hash.slice(1));
    if (section) section.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, hash, key]);

  return (
    <AppShell className="min-h-dvh">
      {hasSidebar ? (
        <SettingsSidebar />
      ) : (
        <AppHeader className="border-b" actions={<SettingsLink />} />
      )}
      <main className="w-full min-w-0 flex-1 px-5 pt-4 pb-12 md:px-10 md:pt-7 md:pb-18 lg:pt-18 lg:pb-20 xl:px-18">
        <div className="flex flex-col gap-10 md:gap-12 lg:gap-14">
          <Outlet
            context={
              {
                pastTasks,
                setPastTasks,
                retention,
                setRetention,
              } satisfies PastTasksContext
            }
          />
        </div>
      </main>
    </AppShell>
  );
}
